import type { KeyboardEvent, PointerEvent, Ref } from "react";
import { followPointer } from "./drag";
import { plot, type Size } from "./stage";
import {
  type Bezier,
  bounceFor,
  clamp,
  overshoot,
  progressAt,
  type Timing,
  timeAt,
} from "./timing";

const round = (value: number) => Math.round(value * 100) / 100;

const NUDGES: Record<string, [number, number]> = {
  ArrowRight: [6, 0],
  ArrowLeft: [-6, 0],
  ArrowUp: [0, -6],
  ArrowDown: [0, 6],
};

type Point = [number, number];

/** Typed numbers can reach past the graph. Their dots wait at its edge, where a hand can get them. */
const inside = (py: number, size: Size) => clamp(py, 8, size.height - 8);

/** Where the white dots sit: a curve's two handles, or the top of a spring's first bounce. */
function handlesOf(timing: Timing, size: Size): Point[] {
  const { x, y } = plot(size, timing.ms);
  if (timing.type === "curve") {
    const [x1, y1, x2, y2] = timing.bezier;
    return [
      [x(x1 * timing.ms), inside(y(y1), size)],
      [x(x2 * timing.ms), inside(y(y2), size)],
    ];
  }
  if (overshoot(timing) === 0) return [[x(timeAt(timing, 0.97)), y(1)]];
  let peak = 0;
  let when = 0;
  for (let ms = 0; ms <= timing.ms; ms++) {
    const progress = progressAt(timing, ms);
    if (progress > peak) {
      peak = progress;
      when = ms;
    }
  }
  return [[x(when), y(peak)]];
}

/** Moves a white dot by `dx` and `dy` px. */
function reshape(timing: Timing, size: Size, index: number, [dx, dy]: Point): Timing {
  const { x, y, time, progress } = plot(size, timing.ms);
  if (timing.type === "spring") {
    const [, py] = handlesOf(timing, size)[0];
    const percent = clamp((progress(py + dy) - 1) * 100, 0.6, 28);
    return { type: "spring", bounce: clamp(round(bounceFor(percent)), 0.05, 0.6), ms: timing.ms };
  }
  const bezier = [...timing.bezier] as [number, number, number, number];
  const across = bezier[index * 2];
  const up = bezier[index * 2 + 1];
  if (dx) bezier[index * 2] = round(clamp(time(x(across * timing.ms) + dx) / timing.ms, 0, 1));
  const at = y(up);
  const shown = inside(at, size);
  // A dot waiting at the edge keeps its number until it is clearly pulled back into the graph.
  const waiting = at !== shown && (Math.abs(dy) < 6 || dy > 0 === at > shown);
  if (dy && !waiting)
    bezier[index * 2 + 1] = round(clamp(progress(shown + dy), Math.min(0, up), Math.max(1.28, up)));
  return { type: "curve", bezier: bezier as Bezier, ms: timing.ms };
}

export interface CurveGraphProps {
  timing: Timing;
  size: Size;
  editing: boolean;
  /** Shown until the first change. */
  hint: boolean;
  refs: { graph: Ref<HTMLDivElement>; line: Ref<SVGPathElement>; drawn: Ref<SVGPathElement> };
  dotRef: Ref<HTMLButtonElement>;
  onScrub: (event: PointerEvent) => void;
  onScrubKey: (event: KeyboardEvent) => void;
  onReshape: (timing: Timing) => void;
  onReshaped: () => void;
}

/** The lines are drawn by the stage as the piece moves; this renders what the hand can hold. */
export function CurveGraph({
  timing,
  size,
  editing,
  hint,
  refs,
  dotRef,
  onScrub,
  onScrubKey,
  onReshape,
  onReshaped,
}: CurveGraphProps) {
  const { left, right, y } = plot(size, timing.ms);
  const handles = handlesOf(timing, size);
  const isCurve = timing.type === "curve";

  const grab = (event: PointerEvent<HTMLButtonElement>, pressed: number) => {
    if (event.button) return;
    event.preventDefault();
    const box = event.currentTarget.parentElement?.getBoundingClientRect();
    let index = pressed;
    if (box && handles.length > 1) {
      // The dots can overlap, so take the one nearest the pointer.
      const distance = ([px, py]: Point) =>
        Math.hypot(event.clientX - box.left - px, event.clientY - box.top - py);
      index = distance(handles[0]) < distance(handles[1]) ? 0 : 1;
    }
    followPointer(
      event,
      (dx, dy) => onReshape(reshape(timing, size, index, [dx, dy])),
      (dragged) => dragged && onReshaped(),
    );
  };

  const nudge = (event: KeyboardEvent, index: number) => {
    const by = NUDGES[event.key];
    if (!by) return;
    event.preventDefault();
    onReshape(reshape(timing, size, index, by));
  };

  return (
    <div className="easing-graph" ref={refs.graph}>
      {hint && <p>{isCurve ? "Drag the white dots" : "Drag the white dot up or down"}</p>}
      <svg aria-hidden="true">
        <path
          className="easing-limits"
          d={`M${left} ${y(0).toFixed(1)}H${right}M${left} ${y(1).toFixed(1)}H${right}`}
        />
        {editing && isCurve && (
          <path
            className="easing-arms"
            d={`M${left} ${y(0)}L${handles[0].join(" ")}M${right} ${y(1)}L${handles[1].join(" ")}`}
          />
        )}
        <path className="easing-line" ref={refs.line} />
        <path className="easing-line easing-drawn" ref={refs.drawn} />
      </svg>
      <button
        type="button"
        className="easing-dot"
        ref={dotRef}
        aria-label="Move through time"
        onPointerDown={onScrub}
        onKeyDown={onScrubKey}
      />
      {editing &&
        handles.map(([px, py], index) => {
          const name = isCurve ? (index ? "How it lands" : "How it starts") : "How far it bounces";
          return (
            <button
              key={name}
              type="button"
              className="easing-handle"
              aria-label={name}
              title={name}
              style={{ left: px, top: py }}
              onPointerDown={(event) => grab(event, index)}
              onKeyDown={(event) => nudge(event, index)}
            />
          );
        })}
    </div>
  );
}
