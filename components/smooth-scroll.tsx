"use client";

import { useEffect, useSyncExternalStore } from "react";

const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(REDUCE);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
/** Follows the system setting live, so switching it on mid-visit stops the glide at once. */
const useReduceMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCE).matches,
    () => false,
  );

/**
 * Site-wide smooth wheel scrolling.
 *
 * Wheel input is interpolated so scroll-linked animations move continuously instead of in
 * ~100px wheel steps. Touch and keyboard keep native scrolling, so devices whose main pointer
 * is touch never download the engine. With reduced motion on, the page scrolls natively: the glide is motion
 * the reader did not ask for.
 */
export function SmoothScroll() {
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    import("@/lib/smooth-scroll-engine").then(({ startSmoothScroll }) => {
      if (!cancelled) stop = startSmoothScroll();
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [reduceMotion]);

  return null;
}
