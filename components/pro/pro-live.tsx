"use client";

import { type ComponentType, useEffect, useRef, useState } from "react";

type Background = ComponentType<Record<string, unknown>>;

/** The settings each background was photographed with, so the running one starts where it stood. */
const settings: Record<string, Record<string, unknown>> = {
  "background/aurora": { motion: "drift", seed: 3 },
  "background/fin-ribbon": { drift: 12 },
  "background/lava-lake": { motion: "drift", seed: 3 },
  "background/mercury": { motion: "drift", seed: 3 },
  "background/nebula": { seed: 3 },
  "background/oil-film": { motion: "drift", seed: 3 },
  "background/pill-meter": { rest: 0.74 },
  "background/prism-light": { motion: "drift", seed: 3 },
  "background/rain-window": { seed: 3 },
  "background/reeded-glass": { size: 0.18 },
  "background/warp-streaks": { motion: "drift", reach: 0.12, seed: 3 },
};

/** Long enough that sweeping the pointer across the page starts nothing. */
const INTENT = 120;
/** The fade out in pro-page.css. Shorter than INTENT, so one background leaves before the next. */
const FADE_OUT = 100;

/** Runs a Pro background over its still picture while `on`, and removes it once it has faded. */
export function ProLive({ id, on }: { id: string; on: boolean }) {
  const [Background, setBackground] = useState<Background | null>(null);
  const [shown, setShown] = useState(false);
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!on) {
      setShown(false);
      const timer = window.setTimeout(() => setBackground(null), FADE_OUT);
      return () => window.clearTimeout(timer);
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const { publishedComponentLoaders } = await import("@/lib/generated/published-loaders");
        const loaded = await publishedComponentLoaders[id]?.();
        if (!cancelled && loaded) setBackground(() => loaded.default as Background);
      } catch {
        // The still picture stays.
      }
    }, INTENT);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [id, on]);

  // Also runs when the pointer comes back mid-fade, while the background is still mounted.
  useEffect(() => {
    if (!Background || !on) return;
    // Two frames: the background's first drawing is on screen before it fades in.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setShown(true));
    });
    return () => cancelAnimationFrame(frame);
  }, [Background, on]);

  useEffect(() => {
    const element = layer.current;
    if (!Background || !element) return;
    const canvases = [...element.querySelectorAll("canvas")];
    return () => {
      // Browsers keep only a few graphics contexts alive, so hand each one back right away.
      for (const canvas of canvases) {
        canvas.getContext("webgl")?.getExtension("WEBGL_lose_context")?.loseContext();
      }
    };
  }, [Background]);

  if (!Background) return null;
  return (
    <div ref={layer} className="pro-screen-live" data-shown={shown && on} aria-hidden="true">
      <Background {...settings[id]} className="h-full min-h-0 w-full" />
    </div>
  );
}
