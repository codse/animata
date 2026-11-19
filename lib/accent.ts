"use client";

import { useSyncExternalStore } from "react";

/** Accent presets, defined in OKLCH so each family keeps the same lightness and chroma logic. */
export type AccentPreset = { id: string; name: string; l: number; c: number; h: number };

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: "violet", name: "Violet", l: 0.55, c: 0.13, h: 285 },
  { id: "cobalt", name: "Cobalt", l: 0.52, c: 0.19, h: 262 },
  { id: "lagoon", name: "Lagoon", l: 0.62, c: 0.11, h: 205 },
  { id: "moss", name: "Moss", l: 0.58, c: 0.13, h: 145 },
  { id: "saffron", name: "Saffron", l: 0.84, c: 0.17, h: 88 },
  { id: "tomato", name: "Tomato", l: 0.62, c: 0.2, h: 30 },
  { id: "rose", name: "Rose", l: 0.6, c: 0.19, h: 0 },
  { id: "graphite", name: "Graphite", l: 0.4, c: 0.01, h: 60 },
];

const STORAGE_KEY = "animata:accent";
const DEFAULT_ID = "violet";
const listeners = new Set<() => void>();
let currentId: string | null = null;

function read(): string {
  if (currentId) return currentId;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    currentId = ACCENT_PRESETS.some((preset) => preset.id === saved)
      ? (saved as string)
      : DEFAULT_ID;
  } catch {
    currentId = DEFAULT_ID;
  }
  return currentId;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setAccent(id: string) {
  if (!ACCENT_PRESETS.some((preset) => preset.id === id) || id === read()) return;
  currentId = id;
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {}
  for (const listener of listeners) listener();
}

export function useAccent(): AccentPreset {
  const id = useSyncExternalStore(subscribe, read, () => DEFAULT_ID);
  return ACCENT_PRESETS.find((preset) => preset.id === id) ?? ACCENT_PRESETS[0];
}

export const isDefaultAccent = (preset: AccentPreset) => preset.id === DEFAULT_ID;

export const oklch = ({ l, c, h }: { l: number; c: number; h: number }) => `oklch(${l} ${c} ${h})`;

/** Colors derived from one accent, as hex so any component prop can take them. */
export type AccentPalette = {
  base: string;
  light: string;
  dark: string;
  soft: string;
  foreground: string;
  /** "h s% l%" channels for the --accent token that Tailwind reads as hsl(var(--accent)). */
  channels: string;
};

const cache = new Map<string, AccentPalette>();
let probe: CanvasRenderingContext2D | null = null;

function rgbOf(color: string): [number, number, number] {
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return [0, 0, 0];
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = "#000";
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

const hex = (rgb: number[]) => `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

function luminance([r, g, b]: number[]) {
  const linear = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

function contrast(a: number[], b: number[]) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

function channels([r, g, b]: number[]) {
  const [rn, gn, bn] = [r / 255, g / 255, b / 255];
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
  }
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return `${Math.round((h * 60 + 360) % 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/** Measured in the browser, so it needs the DOM. Results are cached per preset. */
export function accentPalette(preset: AccentPreset): AccentPalette {
  const cached = cache.get(preset.id);
  if (cached) return cached;
  const base = rgbOf(oklch(preset));
  const ink = [31, 31, 31];
  const white = [255, 255, 255];
  const palette = {
    base: hex(base),
    light: hex(
      rgbOf(oklch({ l: Math.min(0.92, preset.l + 0.15), c: preset.c * 0.75, h: preset.h - 6 })),
    ),
    dark: hex(rgbOf(oklch({ l: Math.max(0.25, preset.l - 0.16), c: preset.c, h: preset.h + 8 }))),
    soft: hex(rgbOf(oklch({ l: 0.9, c: preset.c * 0.35, h: preset.h }))),
    foreground: contrast(base, ink) >= contrast(base, white) ? "#1f1f1f" : "#ffffff",
    channels: channels(base),
  };
  cache.set(preset.id, palette);
  return palette;
}
