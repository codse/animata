/** The math behind the easings page. Nothing here knows about React or the DOM. */

export type Bezier = readonly [number, number, number, number];

/** The shape of a move, without its length. */
export type Shape =
  | { type: "curve"; bezier: Bezier }
  /** `bounce` is 1 minus the damping ratio: 0 settles without going past the end. */
  | { type: "spring"; bounce: number; stiffness?: number; damping?: number };

/** A shape and how long the whole move takes, a spring's settling included. */
export type Timing = Shape & { ms: number };

export const MIN_MS = 100;
export const MAX_MS = 800;
export const MAX_BOUNCE = 25;
/** The most `bounce` a spring can have when it is not set by stiffness and damping. */
export const MAX_SPRING = 0.6;
export const STIFFNESS = { min: 50, max: 1500 } as const;
export const DAMPING = { min: 5, max: 100 } as const;

export const LINEAR: Bezier = [0, 0, 1, 1];

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export const curve = (...bezier: [number, number, number, number]): Shape => ({
  type: "curve",
  bezier,
});

const isLinear = (bezier: Bezier) => bezier.every((value, index) => value === LINEAR[index]);

export function bezierAt([x1, y1, x2, y2]: Bezier, x: number) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let low = 0;
  let high = 1;
  let s = x;
  for (let i = 0; i < 26; i++) {
    const u = 1 - s;
    if (3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s < x) low = s;
    else high = s;
    s = (low + high) / 2;
  }
  const u = 1 - s;
  return 3 * u * u * s * y1 + 3 * u * s * s * y2 + s * s * s;
}

/** Where a spring is after `periods` of its undamped swing. */
function springAt(bounce: number, periods: number) {
  if (periods <= 0) return 0;
  // Exactly 1 divides by zero below, so sit just beside it.
  const ratio = Math.abs(bounce) < 0.0005 ? 0.9995 : 1 - bounce;
  const w = 2 * Math.PI * periods;
  if (ratio > 1) {
    const q = Math.sqrt(ratio * ratio - 1);
    return (
      1 -
      ((q + ratio) * Math.exp((q - ratio) * w) + (q - ratio) * Math.exp((-q - ratio) * w)) / (2 * q)
    );
  }
  const q = Math.sqrt(1 - ratio * ratio);
  return 1 - Math.exp(-ratio * w) * (Math.cos(q * w) + (ratio / q) * Math.sin(q * w));
}

const settled = new Map<string, number>();

/** How many periods a spring needs before it stays within half a percent of its end. */
function settlePeriods(bounce: number) {
  const key = bounce.toFixed(3);
  const known = settled.get(key);
  if (known !== undefined) return known;
  let last = 0;
  for (let u = 0; u < 8; u += 0.01) if (Math.abs(springAt(bounce, u) - 1) > 0.005) last = u;
  settled.set(key, last + 0.01);
  return last + 0.01;
}

/**
 * A spring over its whole time, as the numbers in `1 - e^(-decay p) (cos(swing p) + ...)`. One that
 * is damped too hard to swing uses cosh and sinh instead.
 */
export function springWave(bounce: number) {
  const ratio = Math.abs(bounce) < 0.0005 ? 0.9995 : 1 - bounce;
  const w = 2 * Math.PI * settlePeriods(bounce);
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return {
    decay: round(ratio * w),
    swing: round(Math.sqrt(Math.abs(1 - ratio * ratio)) * w),
    bounces: ratio < 1,
  };
}

/** The bounce whose spring goes `percent` past its end before it settles. */
export function bounceFor(percent: number) {
  if (percent <= 0) return 0;
  const log = Math.log(percent / 100);
  return 1 + log / Math.sqrt(Math.PI ** 2 + log * log);
}

/** Progress after `ms`, from 0 to 1 and past it while a move overshoots. */
export function progressAt(timing: Timing, ms: number) {
  if (ms >= timing.ms) return 1;
  const share = ms / timing.ms;
  return timing.type === "curve"
    ? bezierAt(timing.bezier, share)
    : springAt(timing.bounce, share * settlePeriods(timing.bounce));
}

/** The first moment a move reaches `progress`. */
export function timeAt(timing: Timing, progress: number) {
  if (progress >= 1) return timing.ms;
  for (let ms = 0; ms <= timing.ms; ms++) if (progressAt(timing, ms) >= progress) return ms;
  return timing.ms;
}

/** How far past the end a move goes, in percent. */
export function overshoot(timing: Timing) {
  let peak = 1;
  for (let i = 0; i <= 100; i++) peak = Math.max(peak, progressAt(timing, (timing.ms * i) / 100));
  return Math.round((peak - 1) * 100);
}

/** The two numbers spring libraries ask for, with a mass of 1. */
export function springValues(timing: Timing & { type: "spring" }) {
  if (timing.stiffness && timing.damping)
    return { stiffness: timing.stiffness, damping: timing.damping };
  const w = (2 * Math.PI * settlePeriods(timing.bounce)) / (timing.ms / 1000);
  return {
    stiffness: Math.round(w * w),
    damping: Math.round(2 * (1 - timing.bounce) * w * 10) / 10,
  };
}

/**
 * A spring from stiffness and damping. Pairs far too loose or too stiff never settle in a usable
 * time, so damping follows stiffness.
 */
export function springFrom(stiffness: number, wantedDamping: number): Timing & { type: "spring" } {
  const w = Math.sqrt(stiffness);
  const damping = clamp(
    wantedDamping,
    Math.ceil(0.7 * w),
    Math.min(DAMPING.max, Math.floor(3 * w)),
  );
  const bounce = 1 - damping / (2 * w);
  return {
    type: "spring",
    bounce,
    ms: Math.round((2000 * Math.PI * settlePeriods(bounce)) / w),
    stiffness,
    damping,
  };
}

/**
 * Keeps a timing within what the page's address can bring back. A spring set by stiffness and damping
 * has its own limits, and takes as long as it needs.
 */
export function withinLimits(timing: Timing): Timing {
  if (timing.type === "spring" && timing.stiffness && timing.damping) return timing;
  const ms = clamp(timing.ms, MIN_MS, MAX_MS);
  return timing.type === "curve"
    ? { ...timing, ms }
    : { ...timing, bounce: clamp(timing.bounce, 0, MAX_SPRING), ms };
}

/** Pulls a curve's handles back inside the move, so it no longer goes past the end. */
export const withoutOvershoot = ([x1, y1, x2, y2]: Bezier): Bezier => [
  x1,
  Math.min(y1, 1),
  x2,
  Math.min(y2, 1),
];

const LEAVE_AFTER_SPRING: Bezier = [0.32, 0.72, 0, 1];

/** Leaving is quicker than arriving, and never bounces. */
export function closing(timing: Timing): Timing & { type: "curve" } {
  const ms = Math.round((timing.ms * 0.7) / 10) * 10;
  if (timing.type === "spring") return { type: "curve", bezier: LEAVE_AFTER_SPRING, ms };
  const [x1, y1, x2, y2] = timing.bezier;
  return { type: "curve", bezier: [x1, clamp(y1, 0, 1), x2, clamp(y2, 0, 1)], ms };
}

/** The CSS easing function. CSS has no springs, so those become points along the spring. */
export function toCss(timing: Timing) {
  if (timing.type === "curve")
    return isLinear(timing.bezier) ? "linear" : `cubic-bezier(${timing.bezier.join(", ")})`;
  const count = Math.round(clamp(timing.ms / 20, 16, 40));
  const points = Array.from(
    { length: count + 1 },
    (_, i) => Math.round(progressAt(timing, (timing.ms * i) / count) * 1000) / 1000,
  );
  return `linear(${points.join(", ")})`;
}

/** One plain sentence for how a move feels, read from the curve itself. */
export function describe(timing: Timing) {
  const at = (share: number) => progressAt(timing, timing.ms * share);
  if ([0.2, 0.4, 0.6, 0.8].every((share) => Math.abs(at(share) - share) < 0.05))
    return "Same speed all the way.";
  const past = overshoot(timing);
  if (past > 0) return `Goes ${past}% too far, then settles.`;
  const early = at(0.15);
  const start =
    early < 0.06
      ? "Starts slowly"
      : early > 0.6
        ? "Jumps ahead"
        : early > 0.35
          ? "Starts fast"
          : "Starts smoothly";
  const late = at(0.8);
  const end = late > 0.94 ? "lands softly" : late > 0.82 ? "slows to a stop" : "stops hard";
  return `${start} and ${end}.`;
}

/** A small drawing of the shape, in a 48 by 30 box. */
export function thumbnail(shape: Shape) {
  const timing: Timing = { ...shape, ms: 100 };
  let path = "";
  for (let i = 0; i <= 30; i++) {
    const x = (3 + i * 1.4).toFixed(1);
    const y = (25 - progressAt(timing, (100 * i) / 30) * 19).toFixed(1);
    path += `${i ? "L" : "M"}${x} ${y}`;
  }
  return path;
}
