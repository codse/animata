import { FEELS, MOVES, type MoveId } from "./presets";
import { bezierAt, clamp, closing, progressAt, type Timing, timeAt } from "./timing";

/** The inner edge of the graph, in px. */
const PAD = 18;
/** The top quarter stays free, so a bounce has room. */
const RISE = 0.74;
const SCREEN = 700;
const SLOW = 0.2;
const SOFT = FEELS.soft.shape.type === "curve" ? FEELS.soft.shape.bezier : ([0, 0, 1, 1] as const);

export interface Size {
  width: number;
  height: number;
}

/** Between a moment in the move and a point in the graph. */
export function plot({ width, height }: Size, ms: number) {
  const floor = height - PAD;
  return {
    x: (time: number) => PAD + (time / ms) * (width - PAD * 2),
    y: (progress: number) => floor - progress * floor * RISE,
    time: (x: number) => ((x - PAD) / (width - PAD * 2)) * ms,
    progress: (y: number) => (floor - y) / (floor * RISE),
    left: PAD,
    right: width - PAD,
  };
}

export interface StageParts {
  phone: HTMLElement;
  screen: HTMLElement;
  dim: HTMLElement;
  pieces: Record<MoveId, HTMLElement>;
  graph: HTMLElement;
  line: SVGPathElement;
  drawn: SVGPathElement;
  dot: HTMLElement;
}

/**
 * Plays the move on the phone and draws the curve in step with it. It writes styles directly, so a
 * running move never re-renders the page; React only hears when playing starts or stops.
 */
export class Stage {
  timing: Timing;
  move: MoveId;
  slow = false;
  /** Set by the page. */
  onPlaying: (playing: boolean) => void = () => {};
  onResize: (size: Size) => void = () => {};

  private parts: StageParts | null = null;
  private size: Size = { width: 400, height: 250 };
  private zoom = 1;
  private time = 0;
  /** While closing, the piece follows its own shorter curve instead of `time`. */
  private closingAt: number | null = null;
  private from: Timing | null = null;
  private mix = 1;
  private frame = 0;
  private bendFrame = 0;
  private timer = 0;

  constructor(move: MoveId, timing: Timing) {
    this.move = move;
    this.timing = timing;
  }

  attach(parts: StageParts) {
    this.parts = parts;
    const measure = () => {
      this.zoom = parts.phone.clientHeight / SCREEN || 1;
      parts.screen.style.transform = `scale(${this.zoom})`;
      const width = Math.round(parts.graph.clientWidth);
      const height = Math.round(parts.graph.clientHeight);
      // The graph has no size while the list of presets covers it.
      if (width && height && (width !== this.size.width || height !== this.size.height)) {
        this.size = { width, height };
        this.onResize(this.size);
      }
      this.paint();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(parts.phone);
    observer.observe(parts.graph);
    measure();
    return () => {
      observer.disconnect();
      this.halt();
      cancelAnimationFrame(this.bendFrame);
      this.parts = null;
    };
  }

  get progress() {
    return progressAt(this.timing, this.time);
  }

  private get still() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  paint() {
    if (!this.parts) return;
    const { pieces, dim, line, drawn, dot } = this.parts;
    const { move, timing } = this;
    const progress = this.closingAt ?? this.progress;
    const { from, to } = MOVES[move];
    const top = from + (to - from) * progress;
    for (const id of Object.keys(pieces) as MoveId[])
      pieces[id].style.visibility = id === move ? "visible" : "hidden";
    const piece = pieces[move];
    piece.style.transform =
      move === "menu"
        ? `scale(${((606 - top) / 250).toFixed(4)})`
        : `translateY(${(top - to).toFixed(2)}px)`;
    const fades = move === "menu" || move === "dialog";
    piece.style.opacity = String(fades ? clamp(progress, 0, 1) : 1);
    const dims = move === "dialog" || move === "sheet";
    dim.style.opacity = String(dims ? clamp(progress, 0, 1) * 0.34 : 0);

    // The line stays gray until the move has been there, so it draws itself as the piece moves.
    const at = (share: number) => {
      const next = progressAt(timing, timing.ms * share);
      if (!this.from) return next;
      return progressAt(this.from, this.from.ms * share) * (1 - this.mix) + next * this.mix;
    };
    const { x, y } = plot(this.size, 1);
    const point = (share: number) => `${x(share).toFixed(1)} ${y(at(share)).toFixed(1)}`;
    const now = clamp(this.time / timing.ms, 0, 1);
    let whole = "";
    let past = "";
    for (let i = 0; i <= 90; i++) {
      const step = `${i ? "L" : "M"}${point(i / 90)}`;
      whole += step;
      if (i / 90 <= now) past += step;
    }
    line.setAttribute("d", whole);
    drawn.setAttribute("d", now > 0 ? `${past}L${point(now)}` : "");
    dot.style.left = `${x(now)}px`;
    dot.style.top = `${y(at(now))}px`;
  }

  /** Bends the old line into the new one. */
  private bend() {
    cancelAnimationFrame(this.bendFrame);
    this.from = null;
    if (this.still) return;
    const start = performance.now();
    this.from = this.timing;
    this.mix = 0;
    const step = (now: number) => {
      const share = clamp((now - start) / 280, 0, 1);
      this.mix = bezierAt(SOFT, share);
      if (share >= 1) this.from = null;
      this.paint();
      if (share < 1) this.bendFrame = requestAnimationFrame(step);
    };
    this.bendFrame = requestAnimationFrame(step);
  }

  private halt() {
    this.closingAt = null;
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.timer);
  }

  stop() {
    this.halt();
    this.onPlaying(false);
  }

  /** Opens from wherever the piece is, or closes it. */
  run(open: boolean, then?: () => void) {
    this.halt();
    if (this.still) {
      this.time = open ? this.timing.ms : 0;
      this.paint();
      if (then) then();
      else this.onPlaying(false);
      return;
    }
    this.onPlaying(true);
    const out = closing(this.timing);
    const start = Math.min(1, this.progress);
    let last = performance.now();
    let spent = 0;
    const step = (now: number) => {
      const delta = Math.min(now - last, 50) * (this.slow ? SLOW : 1);
      last = now;
      let done: boolean;
      if (open) {
        this.time = Math.min(this.timing.ms, this.time + delta);
        done = this.time >= this.timing.ms;
      } else {
        spent += delta;
        done = spent >= out.ms;
        this.closingAt = done ? null : start * (1 - progressAt(out, spent));
        this.time = this.closingAt === null ? 0 : timeAt(this.timing, this.closingAt);
      }
      this.paint();
      if (!done) this.frame = requestAnimationFrame(step);
      else if (then) this.timer = window.setTimeout(then, 260);
      else this.onPlaying(false);
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Plays the opening, closing first when it is already open. */
  play() {
    if (this.time <= 0) this.run(true);
    else this.run(false, () => this.run(true));
  }

  /** The first play. Then the piece dips once and comes back, to show that it can be dragged. */
  introduce() {
    if (this.still) this.run(true);
    else this.timer = window.setTimeout(() => this.run(true, () => this.dip()), 700);
  }

  private dip() {
    this.onPlaying(false);
    if (this.still) return;
    const start = performance.now() + 500;
    const step = (now: number) => {
      const share = clamp((now - start) / 1000, 0, 1);
      const depth = Math.sin(Math.PI * bezierAt([0.45, 0, 0.55, 1], share)) ** 2;
      this.time = this.timing.ms * (1 - 0.55 * depth);
      this.paint();
      if (share < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Goes on from where it stopped, or plays again from the start. */
  resume() {
    if (this.time > 0 && this.time < this.timing.ms) this.run(true);
    else this.play();
  }

  /** Shows a new choice and plays it. A new component starts closed. */
  show(move: MoveId, timing: Timing) {
    this.halt();
    this.bend();
    const share = this.time / this.timing.ms;
    this.time = move === this.move ? share * timing.ms : 0;
    this.move = move;
    this.timing = timing;
    this.play();
  }

  /** Follows a slider or a handle: open, still, on the new timing. */
  tune(timing: Timing) {
    this.halt();
    cancelAnimationFrame(this.bendFrame);
    this.from = null;
    this.timing = timing;
    this.time = timing.ms;
    this.paint();
  }

  seek(ms: number) {
    this.time = clamp(ms, 0, this.timing.ms);
    this.paint();
  }

  get now() {
    return this.time;
  }

  /** Moves the piece from `progress` by a drag of `dy` px on the phone. */
  dragTo(progress: number, dy: number) {
    const { from, to } = MOVES[this.move];
    this.seek(timeAt(this.timing, clamp(progress + dy / this.zoom / (to - from), 0, 1)));
  }
}
