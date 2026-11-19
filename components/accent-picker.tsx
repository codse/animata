"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { ACCENT_PRESETS, type AccentPreset, setAccent, useAccent } from "@/lib/accent";
import { cn } from "@/lib/utils";

type Rgb = [number, number, number];
type Light = { x: number; y: number; k: number };

// Orb palette in linear light, derived from the preset in OKLCH: the accent fills the body, a
// shade and a lighter band from the same hue move through it, and the rim tints toward neighbors.
function oklchToLinear(l: number, c: number, h: number): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const lms = [
    (l + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    (l - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    (l - 0.0894841775 * a - 1.291485548 * b) ** 3,
  ];
  return [
    4.0767416621 * lms[0] - 3.3077115913 * lms[1] + 0.2309699292 * lms[2],
    -1.2684380046 * lms[0] + 2.6097574011 * lms[1] - 0.3413193965 * lms[2],
    -0.0041960863 * lms[0] - 0.7034186147 * lms[1] + 1.707614701 * lms[2],
  ];
}
const encode = (v: number) => {
  const c = Math.min(1, Math.max(0, v));
  return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
};
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const mix = (p: Rgb, q: Rgb, t: number): Rgb => [
  p[0] + (q[0] - p[0]) * t,
  p[1] + (q[1] - p[1]) * t,
  p[2] + (q[2] - p[2]) * t,
];

function orbFor({ l, c, h }: AccentPreset, index: number) {
  const chroma = Math.max(c, 0.02);
  let seed = Math.sin((index + 40) * 9301 + 49297) * 233280;
  const random = () => {
    seed = Math.sin(seed) * 10000;
    return seed - Math.floor(seed);
  };
  return {
    deep: oklchToLinear(Math.max(0.28, l - 0.12), chroma * 1.05, h + 8),
    mid: oklchToLinear(l, chroma, h),
    pale: oklchToLinear(Math.min(0.94, l + 0.17), chroma * 0.6, h - 6),
    fringeA: oklchToLinear(Math.min(0.9, l + 0.08), chroma * 0.9, h + 32),
    fringeB: oklchToLinear(Math.max(0.3, l - 0.04), chroma, h - 30),
    angle: random() * Math.PI * 2,
    bandY: -0.4 + random() * 0.3,
    phase: random() * 10,
  };
}
const ORBS = ACCENT_PRESETS.map(orbFor);

function drawOrb(canvas: HTMLCanvasElement, orb: (typeof ORBS)[number], t: number, light: Light) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const n = canvas.width;
  const image = ctx.createImageData(n, n);
  const data = image.data;
  const ca = Math.cos(orb.angle);
  const sa = Math.sin(orb.angle);
  const time = orb.phase + t;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x / n) * 2 - 1;
      const ny = (y / n) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const alpha = 1 - smooth(0.6, 0.88, r);
      if (alpha <= 0.002) continue;
      const u = nx * ca + ny * sa;
      const v = -nx * sa + ny * ca;
      const warp = 0.28 * Math.sin(v * 2.1 + time * 0.8) + 0.16 * Math.sin(u * 2.7 - time * 0.55);
      let col = mix(orb.mid, orb.deep, 0.65 * smooth(0.05, 0.9, u + warp));
      const band =
        Math.exp(-((v + 0.35 * Math.sin(u * 1.6 + time * 0.4) - orb.bandY) ** 2) * 6) *
        smooth(0.2, -0.6, u);
      col = mix(col, orb.pale, band * 0.5);
      const angle = Math.atan2(ny, nx);
      const rim = smooth(0.45, 0.7, r) * (1 - smooth(0.7, 0.88, r));
      col = mix(col, orb.fringeA, rim * Math.max(0, Math.cos(angle - orb.angle - 0.6)) ** 3 * 0.45);
      col = mix(col, orb.fringeB, rim * Math.max(0, Math.cos(angle - orb.angle + 2.4)) ** 3 * 0.4);
      if (light.k > 0.001) {
        const glow = Math.exp(-((nx - light.x) ** 2 + (ny - light.y) ** 2) * 5.5) * light.k;
        col = mix(col, orb.pale, glow * 0.85);
        const lift = 1 + light.k * 0.12;
        col = [col[0] * lift, col[1] * lift, col[2] * lift];
      }
      const grain = (Math.random() - 0.5) * 0.03;
      const i = (y * n + x) * 4;
      data[i] = encode(col[0] + grain);
      data[i + 1] = encode(col[1] + grain);
      data[i + 2] = encode(col[2] + grain);
      data[i + 3] = 255 * alpha;
    }
  }
  ctx.putImageData(image, 0, 0);
}

// Physical springs baked into CSS linear() curves: mass, stiffness and damping, not a bezier guess.
function springCurve(mass: number, stiffness: number, damping: number) {
  const dt = 1 / 120;
  const points: number[] = [];
  let x = 0;
  let v = 0;
  let t = 0;
  let settled = 0;
  while (t < 2.5 && settled <= 6) {
    v += ((stiffness * (1 - x) - damping * v) / mass) * dt;
    x += v * dt;
    t += dt;
    points.push(x);
    settled = Math.abs(1 - x) < 0.001 && Math.abs(v) < 0.01 ? settled + 1 : 0;
  }
  const step = Math.max(1, Math.floor(points.length / 48));
  const samples = points.filter((_, i) => i % step === 0).map((p) => +p.toFixed(4));
  samples[samples.length - 1] = 1;
  return { easing: `linear(0, ${samples.join(", ")})`, duration: Math.round(t * 1000) };
}
const SELECT = springCurve(1.4, 210, 25);
const PRESS = springCurve(0.6, 520, 34);
const DOT = springCurve(1, 180, 24);

const REST: Light = { x: -0.35, y: -0.4, k: 0 };

/** Accent picker: one luminous orb per preset. Hover lights the orb under the pointer. */
export function AccentPicker({ className }: { className?: string }) {
  const accent = useAccent();
  const rootRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const state = useRef(
    ACCENT_PRESETS.map(() => ({ time: 0, light: { ...REST }, target: { ...REST }, dirty: true })),
  );
  const hovered = useRef(-1);
  const frame = useRef(0);
  const last = useRef(0);
  const dotAt = useRef<number | null>(null);
  const selected = ACCENT_PRESETS.findIndex((preset) => preset.id === accent.id);
  const selectedRef = useRef(selected);
  selectedRef.current = selected;

  const reduced = () =>
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - (last.current || now)) / 1000);
    last.current = now;
    const still = reduced();
    let busy = false;
    state.current.forEach((orb, k) => {
      const { light, target } = orb;
      const ease = still ? 1 : 1 - Math.exp(-dt * 9);
      light.x += (target.x - light.x) * ease;
      light.y += (target.y - light.y) * ease;
      light.k += (target.k - light.k) * ease;
      const settling =
        Math.abs(target.k - light.k) > 0.002 ||
        Math.hypot(target.x - light.x, target.y - light.y) > 0.002;
      const drifting = !still && (k === selectedRef.current || k === hovered.current);
      if (drifting) orb.time += dt * (k === hovered.current ? 1 : 0.35);
      const canvas = canvases.current[k];
      if (canvas && (drifting || settling || orb.dirty)) {
        drawOrb(canvas, ORBS[k], orb.time, light);
        orb.dirty = false;
      }
      busy ||= drifting || settling;
    });
    frame.current = busy ? requestAnimationFrame(loop) : 0;
    if (!frame.current) last.current = 0;
  };
  const wake = () => {
    if (!frame.current) frame.current = requestAnimationFrame(loop);
  };
  const aim = (k: number, pointer?: { x: number; y: number }) => {
    const orb = state.current[k];
    orb.target =
      k === hovered.current
        ? { x: pointer?.x ?? orb.target.x, y: pointer?.y ?? orb.target.y, k: 0.55 }
        : { ...REST, k: k === selectedRef.current ? 0.3 : 0 };
    orb.dirty = true;
    wake();
  };

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: Relight and move the dot when the accent changes.
  useLayoutEffect(() => {
    for (let k = 0; k < ACCENT_PRESETS.length; k++) {
      aim(k);
      // Paint now rather than waiting for a frame, so the orbs never show blank.
      const orb = state.current[k];
      const canvas = canvases.current[k];
      if (canvas && orb.dirty) {
        drawOrb(canvas, ORBS[k], orb.time, orb.light);
        orb.dirty = false;
      }
    }
    const root = rootRef.current;
    const dot = dotRef.current;
    const canvas = canvases.current[selected];
    if (!root || !dot || !canvas) return;
    const box = root.getBoundingClientRect();
    const rect = canvas.getBoundingClientRect();
    const x = rect.left + rect.width / 2 - box.left;
    const from = dotAt.current;
    dot.style.left = `${x}px`;
    dotAt.current = x;
    if (from === null || reduced() || Math.abs(from - x) < 1) return;
    const stretch = Math.min(3.2, 1 + Math.abs(x - from) / 50);
    for (const animation of dot.getAnimations()) animation.cancel();
    dot.animate(
      [
        { left: `${from}px`, transform: "scaleX(1)" },
        { offset: 0.4, transform: `scaleX(${stretch}) scaleY(0.75)` },
        { left: `${x}px`, transform: "scaleX(1)" },
      ],
      { duration: DOT.duration, easing: DOT.easing },
    );
  }, [selected]);

  const choose = (k: number, focus: boolean) => {
    setAccent(ACCENT_PRESETS[k].id);
    if (focus) rootRef.current?.querySelectorAll<HTMLElement>("[role='radio']")[k]?.focus();
  };

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label="Accent color"
      className={cn("accent-picker", className)}
      style={
        {
          "--accent-spring": SELECT.easing,
          "--accent-spring-duration": `${SELECT.duration}ms`,
          "--accent-press": PRESS.easing,
          "--accent-press-duration": `${PRESS.duration}ms`,
        } as React.CSSProperties
      }
      onKeyDown={(event) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        const count = ACCENT_PRESETS.length;
        if (step) {
          event.preventDefault();
          choose((selected + step + count) % count, true);
        } else if (event.key === "Home" || event.key === "End") {
          event.preventDefault();
          choose(event.key === "Home" ? 0 : count - 1, true);
        }
      }}
    >
      {ACCENT_PRESETS.map((preset, k) => (
        <button
          key={preset.id}
          type="button"
          role="radio"
          aria-checked={k === selected}
          aria-label={preset.name}
          title={preset.name}
          tabIndex={k === selected ? 0 : -1}
          className="accent-orb"
          style={
            { "--orb-color": `oklch(${preset.l} ${preset.c} ${preset.h})` } as React.CSSProperties
          }
          onClick={() => choose(k, false)}
          onPointerEnter={(event) => {
            if (event.pointerType !== "mouse") return;
            hovered.current = k;
            aim(k);
          }}
          onPointerMove={(event) => {
            if (hovered.current !== k) return;
            const rect = event.currentTarget.querySelector("canvas")?.getBoundingClientRect();
            if (!rect) return;
            aim(k, {
              x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
              y: ((event.clientY - rect.top) / rect.height) * 2 - 1,
            });
          }}
          onPointerLeave={() => {
            if (hovered.current === k) hovered.current = -1;
            aim(k);
          }}
        >
          <canvas
            ref={(node) => {
              canvases.current[k] = node;
            }}
            width={48}
            height={48}
          />
        </button>
      ))}
      <span ref={dotRef} className="accent-dot" aria-hidden="true" />
    </div>
  );
}
