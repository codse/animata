/**
 * Runs `callback` when the browser is idle, or after `fallbackDelay` ms where idle callbacks are
 * missing. Returns a function that cancels it. Some Safari versions have `requestIdleCallback`
 * but no `cancelIdleCallback`, so idle callbacks are used only when both exist.
 */
export function whenIdle(callback: () => void, timeout: number, fallbackDelay = 1): () => void {
  if (
    typeof window.requestIdleCallback === "function" &&
    typeof window.cancelIdleCallback === "function"
  ) {
    const id = window.requestIdleCallback(callback, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(callback, fallbackDelay);
  return () => window.clearTimeout(id);
}
