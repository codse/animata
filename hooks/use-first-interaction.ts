"use client";

import { useSyncExternalStore } from "react";

/** Any of these means the reader is here and engaging with the page. */
const ENGAGE = ["pointermove", "pointerdown", "keydown", "touchstart", "wheel", "scroll"] as const;
/** These may start a navigation, so deferred work waits for a quiet stretch after them. */
const ACT = ["pointerdown", "keydown", "touchstart", "click"] as const;
const QUIET_MS = 2000;

let ready = false;
let engaged = false;
let quietTimer: ReturnType<typeof setTimeout> | undefined;
/** Counts quiet stretches, so idle work queued for an earlier one does nothing. */
let stretch = 0;
const listeners = new Set<() => void>();

function flip() {
  if (ready) return;
  ready = true;
  clearTimeout(quietTimer);
  for (const event of ENGAGE) window.removeEventListener(event, onEngage, true);
  for (const event of ACT) window.removeEventListener(event, waitForQuiet, true);
  for (const listener of listeners) listener();
}

/** Milliseconds since the last network response ended (a page the reader opened may still load). */
function sinceLastResponse() {
  const entries = performance.getEntriesByType("resource") as PerformanceResourceTiming[];
  const last = entries.reduce((latest, entry) => Math.max(latest, entry.responseEnd), 0);
  return performance.now() - last;
}

/**
 * Restarts the quiet stretch. When it ends and the network has been still for a second, the work
 * runs once the browser is idle, so it never takes bandwidth from a page that is still loading.
 */
function waitForQuiet() {
  clearTimeout(quietTimer);
  const current = ++stretch;
  const check = () => {
    if (sinceLastResponse() < 1000) {
      quietTimer = setTimeout(check, 500);
      return;
    }
    const idle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1));
    idle(() => current === stretch && flip(), { timeout: 2000 });
  };
  quietTimer = setTimeout(check, QUIET_MS);
}

/**
 * Runs the callback once the network has been still for a second and the browser is idle, without
 * waiting for the reader. For work that costs bandwidth but no main-thread time, like a prefetch.
 */
export function whenNetworkStill(callback: () => void) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let cancelled = false;
  const check = () => {
    if (cancelled) return;
    if (document.readyState !== "complete" || sinceLastResponse() < 1000) {
      timer = setTimeout(check, 500);
      return;
    }
    const idle = window.requestIdleCallback ?? ((run: () => void) => setTimeout(run, 1));
    idle(() => cancelled || callback(), { timeout: 2000 });
  };
  timer = setTimeout(check, 500);
  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}

function onEngage() {
  if (engaged) return;
  engaged = true;
  for (const event of ENGAGE) window.removeEventListener(event, onEngage, true);
  waitForQuiet();
}

function subscribe(listener: () => void) {
  if (!ready && listeners.size === 0) {
    const options = { capture: true, passive: true };
    for (const event of ENGAGE) window.addEventListener(event, onEngage, options);
    for (const event of ACT) window.addEventListener(event, waitForQuiet, options);
  }
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Skips the wait: the reader reached for something that needs the deferred code now. */
export function engageNow() {
  if (typeof window !== "undefined") flip();
}

/**
 * False until the reader has engaged with the page (moved the pointer, scrolled, typed or
 * touched) and the page has then been quiet for a moment, so deferred code (editors, warm-ups)
 * never competes with the first load or with a navigation the reader just started. True for the
 * rest of the visit after that.
 */
export function useFirstInteraction() {
  return useSyncExternalStore(
    subscribe,
    () => ready,
    () => false,
  );
}
