"use client";

import "./easings.css";
import { type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from "react";
import { useCopyReset } from "@/hooks/use-copy-reset";
import { CurveGraph } from "./curve-graph";
import { DemoPhone } from "./demo-phone";
import { followPointer } from "./drag";
import { readLink, writeLink } from "./link";
import {
  activeFeel,
  type Choice,
  FEEL_IDS,
  FEELS,
  findPreset,
  LIBRARY,
  MOVE_IDS,
  MOVES,
  type MoveId,
  reasonFor,
  type Selection,
  timingOf,
} from "./presets";
import { FORMATS, type FormatId, snippet } from "./snippets";
import { type Size, Stage } from "./stage";
import {
  type Bezier,
  bounceFor,
  clamp,
  DAMPING,
  describe,
  MAX_BOUNCE,
  MAX_MS,
  MIN_MS,
  overshoot,
  type Shape,
  STIFFNESS,
  springFrom,
  springValues,
  type Timing,
  thumbnail,
  withoutOvershoot,
} from "./timing";

const START: Selection = { move: "sheet", choice: { type: "pick" }, custom: null };

const THUMBNAILS = new Map(
  [
    ...FEEL_IDS.map((id) => [FEELS[id].name, FEELS[id].shape] as const),
    ...LIBRARY.flatMap((group) => group.presets.map((item) => [item.name, item.shape] as const)),
  ].map(([name, shape]) => [name, thumbnail(shape)]),
);

function Thumbnail({ name, shape }: { name: string; shape?: Shape }) {
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true">
      <path d={shape ? thumbnail(shape) : THUMBNAILS.get(name)} />
    </svg>
  );
}

function Slider({
  label,
  value,
  text = String(value),
  min,
  max,
  step,
  onChange,
  onDone,
}: {
  label: string;
  value: number;
  text?: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  onDone: () => void;
}) {
  const shown = clamp(value, min, max);
  return (
    <label>
      <span>{label}</span>
      <span className="easing-muted">{text}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={shown}
        aria-valuetext={text}
        style={{ "--fill": `${((shown - min) / (max - min)) * 100}%` } as React.CSSProperties}
        onChange={(event) => onChange(Number(event.target.value))}
        onPointerUp={onDone}
        onKeyUp={onDone}
      />
    </label>
  );
}

const inUse = (selection: Selection): Bezier => {
  const { shape } = FEELS[MOVES[selection.move].pick];
  return shape.type === "curve" ? shape.bezier : [0.32, 0.72, 0, 1];
};

export function EasingsPlayground() {
  const [selection, setSelection] = useState(START);
  const [size, setSize] = useState<Size>({ width: 400, height: 250 });
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [editing, setEditing] = useState(false);
  const [touched, setTouched] = useState(false);
  const [browsing, setBrowsing] = useState(false);
  const [format, setFormat] = useState<FormatId>("prompt");
  const [copied, setCopied] = useCopyReset(2600);
  const [copyFailed, setCopyFailed] = useCopyReset(2600);
  const [stage] = useState(() => new Stage(START.move, timingOf(START)));
  /** The last curve and spring someone had, so switching between the two brings them back. */
  const remembered = useRef<{ curve?: Bezier; spring?: Timing }>({});

  const phone = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const toast = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const line = useRef<SVGPathElement>(null);
  const drawn = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const pieces = { sheet, toast, menu, dialog };

  const { move, choice, custom } = selection;
  const timing = timingOf(selection);
  const feel = activeFeel(selection);
  const preset = choice.type === "preset" ? findPreset(choice.name)?.preset : undefined;

  useEffect(() => {
    if (
      !phone.current ||
      !screen.current ||
      !dim.current ||
      !sheet.current ||
      !toast.current ||
      !menu.current ||
      !dialog.current ||
      !graph.current ||
      !line.current ||
      !drawn.current ||
      !dot.current
    )
      return;
    stage.onPlaying = setPlaying;
    stage.onResize = setSize;
    // The page is built ahead of time, so what the address asks for applies here.
    const linked = readLink(window.location.search);
    if (linked) {
      setSelection(linked);
      stage.move = linked.move;
      stage.timing = timingOf(linked);
    }
    const detach = stage.attach({
      phone: phone.current,
      screen: screen.current,
      dim: dim.current,
      pieces: {
        sheet: sheet.current,
        toast: toast.current,
        menu: menu.current,
        dialog: dialog.current,
      },
      graph: graph.current,
      line: line.current,
      drawn: drawn.current,
      dot: dot.current,
    });
    stage.introduce();
    return detach;
  }, [stage]);

  // Sliders and handles change many times a second; the address only needs where they end up.
  useEffect(() => {
    if (selection === START) return;
    const timer = window.setTimeout(() => {
      const url = writeLink(new URL(window.location.href), selection);
      if (url.href !== window.location.href)
        window.history.replaceState(window.history.state, "", url);
    }, 250);
    return () => window.clearTimeout(timer);
  }, [selection]);

  const show = (next: Selection) => {
    setSelection(next);
    stage.show(next.move, timingOf(next));
  };
  const open = (id: MoveId) => show({ ...selection, move: id });
  const choose = (next: Choice) => show({ ...selection, choice: next });

  /** A change by hand. It becomes the person's own version and replaces the last one. */
  const tune = (next: Timing) => {
    setSelection((current) => ({ ...current, choice: { type: "custom" }, custom: next }));
    stage.onPlaying(false);
    stage.tune(next);
  };
  const play = () => stage.play();

  const setBounce = (percent: number) => {
    if (timing.type === "curve") remembered.current.curve = timing.bezier;
    if (percent > 0) {
      tune({ type: "spring", bounce: bounceFor(percent), ms: timing.ms });
      return;
    }
    const bezier =
      timing.type === "curve" ? timing.bezier : (remembered.current.curve ?? inUse(selection));
    tune({ type: "curve", bezier: withoutOvershoot(bezier), ms: timing.ms });
  };

  const setKind = (kind: Timing["type"]) => {
    if (kind === timing.type) return;
    let next: Timing;
    if (timing.type === "curve") {
      remembered.current.curve = timing.bezier;
      const last = remembered.current.spring;
      next =
        last?.ms === timing.ms
          ? last
          : { type: "spring", bounce: bounceFor(overshoot(timing)), ms: timing.ms };
    } else {
      remembered.current.spring = timing;
      const bezier = remembered.current.curve ?? inUse(selection);
      next = { type: "curve", bezier: withoutOvershoot(bezier), ms: timing.ms };
    }
    setTouched(false);
    show({ ...selection, choice: { type: "custom" }, custom: next });
  };

  const pull = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (event.button || target.closest("button")) return;
    event.preventDefault();
    const onPiece = Boolean(target.closest(".easing-card"));
    const start = stage.progress;
    let held = false;
    followPointer(
      event,
      (_, dy) => {
        if (!onPiece) return;
        if (!held) stage.stop();
        held = true;
        stage.dragTo(start, dy);
      },
      (dragged) => {
        if (dragged && onPiece) stage.run(stage.progress > 0.5);
        else if (!dragged && !onPiece) stage.run(stage.now <= 0);
      },
    );
  };

  const scrub = (event: PointerEvent) => {
    if (event.button || !graph.current) return;
    event.preventDefault();
    stage.stop();
    const start = stage.now;
    // The dot runs the width of the graph, less the space at its two ends.
    const perPixel = timing.ms / (size.width - 36);
    followPointer(
      event,
      (dx) => stage.seek(start + dx * perPixel),
      () => {},
    );
  };
  const scrubKey = (event: KeyboardEvent) => {
    const by = { ArrowRight: 10, ArrowLeft: -10 }[event.key];
    if (!by) return;
    event.preventDefault();
    stage.stop();
    stage.seek(stage.now + by);
  };

  const toggleBrowsing = () => {
    setBrowsing(!browsing);
    if (browsing) return;
    requestAnimationFrame(() => {
      const box = list.current;
      const current = box?.querySelector<HTMLElement>("[aria-pressed=true]");
      if (box && current) box.scrollTop = current.offsetTop - box.offsetTop - box.clientHeight / 2;
    });
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet(format, move, timing));
      setCopied(true);
    } catch {
      setCopyFailed(true);
    }
  };

  const chosenFormat = FORMATS.find(({ id }) => id === format) ?? FORMATS[0];
  const spring = timing.type === "spring" ? springValues(timing) : undefined;
  const past = overshoot(timing);

  return (
    <main
      id="main-content"
      className="easings"
      data-editing={editing || undefined}
      data-browsing={browsing || undefined}
    >
      <h1 className="sr-only">Easings</h1>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: Escape closes the list from anywhere */}
      <div
        className="easing-layout"
        onKeyDown={(event) => event.key === "Escape" && setBrowsing(false)}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box */}
        <div className="easing-components" role="group" aria-label="Component">
          {MOVE_IDS.map((id) => (
            <button key={id} type="button" aria-pressed={id === move} onClick={() => open(id)}>
              {MOVES[id].name}
            </button>
          ))}
        </div>

        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box */}
        <div className="easing-feels" role="group" aria-label="Easing">
          {FEEL_IDS.map((id) => {
            const best = id === MOVES[move].pick;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={id === feel}
                onClick={() => choose(best ? { type: "pick" } : { type: "feel", id })}
              >
                <Thumbnail name={FEELS[id].name} />
                {FEELS[id].name}
                {best && <em>Our pick</em>}
              </button>
            );
          })}
          {preset ? (
            <button type="button" aria-pressed onClick={() => choose(choice)}>
              <Thumbnail name={preset.name} />
              {preset.name}
            </button>
          ) : (
            custom && (
              <button
                type="button"
                aria-pressed={choice.type === "custom"}
                onClick={() => choose({ type: "custom" })}
              >
                <Thumbnail name="Custom" shape={custom} />
                Custom
              </button>
            )
          )}
          <button
            type="button"
            className="easing-more"
            aria-expanded={browsing}
            onClick={toggleBrowsing}
          >
            <svg viewBox="0 0 48 30" aria-hidden="true">
              <path d="M5 16h.1M17 16h.1M29 16h.1" />
            </svg>
            More
          </button>
        </div>

        <DemoPhone
          refs={{ phone, screen, dim, piece: (id) => pieces[id] }}
          onPointerDown={pull}
          onOpen={open}
        />
        <button
          type="button"
          className="easing-play"
          onClick={() => (playing ? stage.stop() : stage.resume())}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d={playing ? "M4 3h3v10H4zM9 3h3v10H9z" : "M4.5 2.8v10.4L13 8z"} />
          </svg>
          {playing ? "Pause" : "Play"}
        </button>
        <button
          type="button"
          role="switch"
          className="easing-slow"
          aria-label="Slow motion"
          aria-checked={slow}
          onClick={() => {
            stage.slow = !slow;
            setSlow(!slow);
            play();
          }}
        >
          <i />
          Slow
        </button>

        <div className="easing-side">
          {browsing && (
            <div className="easing-library">
              <div className="easing-row">
                <h2>More</h2>
                <button type="button" onClick={() => setBrowsing(false)}>
                  Done
                </button>
              </div>
              {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box */}
              <div className="easing-list" ref={list} role="group" aria-label="More easings">
                {custom && (
                  <>
                    <h3>Yours</h3>
                    <button
                      type="button"
                      aria-pressed={choice.type === "custom"}
                      onClick={() => choose({ type: "custom" })}
                    >
                      <Thumbnail name="Custom" shape={custom} />
                      <span>Custom</span>
                    </button>
                  </>
                )}
                {LIBRARY.map((group) => (
                  <section key={group.name} aria-label={group.name}>
                    <h3>{group.name}</h3>
                    {group.presets.map(({ name, tech }) => (
                      <button
                        key={name}
                        type="button"
                        aria-pressed={name === preset?.name}
                        onClick={() => choose({ type: "preset", name })}
                      >
                        <Thumbnail name={name} />
                        <span>{name}</span>
                        <small>{tech}</small>
                      </button>
                    ))}
                  </section>
                ))}
              </div>
            </div>
          )}
          <div className="easing-words">
            <h2>{describe(timing)}</h2>
            <p className="easing-muted">{reasonFor(selection)}</p>
          </div>
          <CurveGraph
            timing={timing}
            size={size}
            editing={editing}
            hint={editing && !touched}
            refs={{ graph, line, drawn }}
            dotRef={dot}
            onScrub={scrub}
            onScrubKey={scrubKey}
            onReshape={(next) => {
              setTouched(true);
              tune(next);
            }}
            onReshaped={play}
          />
          <div className="easing-tune">
            <div className="easing-row">
              {editing ? (
                // biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box
                <div className="easing-kind" role="group" aria-label="Edit as">
                  <button
                    type="button"
                    aria-pressed={timing.type === "curve"}
                    onClick={() => setKind("curve")}
                  >
                    Curve
                  </button>
                  <button
                    type="button"
                    aria-pressed={timing.type === "spring"}
                    onClick={() => setKind("spring")}
                  >
                    Spring
                  </button>
                </div>
              ) : (
                <b>Make it yours</b>
              )}
              <button type="button" onClick={() => setEditing(!editing)}>
                {editing ? "Done" : "Edit the curve"}
              </button>
            </div>
            {editing && spring ? (
              <>
                <Slider
                  label="Stiffness"
                  value={spring.stiffness}
                  {...STIFFNESS}
                  step={10}
                  onChange={(value) => tune(springFrom(value, spring.damping))}
                  onDone={play}
                />
                <Slider
                  label="Damping"
                  value={spring.damping}
                  {...DAMPING}
                  step={1}
                  onChange={(value) =>
                    tune(springFrom(clamp(spring.stiffness, STIFFNESS.min, STIFFNESS.max), value))
                  }
                  onDone={play}
                />
              </>
            ) : (
              <>
                <Slider
                  label="Time"
                  value={timing.ms}
                  text={`${timing.ms} ms`}
                  min={MIN_MS}
                  max={MAX_MS}
                  step={10}
                  onChange={(ms) =>
                    tune(
                      timing.type === "curve"
                        ? { type: "curve", bezier: timing.bezier, ms }
                        : { type: "spring", bounce: timing.bounce, ms },
                    )
                  }
                  onDone={play}
                />
                <Slider
                  label="Bounce"
                  value={Math.min(past, MAX_BOUNCE)}
                  text={`${past}%`}
                  min={0}
                  max={MAX_BOUNCE}
                  step={1}
                  onChange={setBounce}
                  onDone={play}
                />
              </>
            )}
          </div>
        </div>

        {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box */}
        <div className="easing-formats" role="group" aria-label="Copy as">
          {FORMATS.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === format}
              onClick={() => setFormat(id)}
            >
              {name}
            </button>
          ))}
        </div>
        <button type="button" className="easing-copy" onClick={copy}>
          {copyFailed ? "Try again" : copied ? "Copied" : `Copy ${chosenFormat.short}`}
          {copied && <span aria-hidden="true">. {chosenFormat.paste}</span>}
        </button>
        <span className="sr-only" role="status">
          {copied ? `Copied. ${chosenFormat.paste}` : copyFailed ? "Copying failed." : ""}
        </span>
      </div>
    </main>
  );
}
