/**
 * Gallery tiles do their heavy work (mounting a live example, measuring what it draws) through
 * this queue. It runs one task at a time in idle time, gives the browser a frame to paint between
 * tasks, and waits for scrolling to settle, so a row of tiles crossing into view never lands as
 * one long frame.
 */

type Task = { run: () => void; priority: () => number };

const SCROLL_SETTLE_MS = 140;
const queue = new Set<Task>();
let lastScroll = -Infinity;
let pending = false;
let listening = false;

function idle(callback: () => void) {
  if ("requestIdleCallback" in window) window.requestIdleCallback(callback, { timeout: 400 });
  else setTimeout(callback, 1);
}

function schedule(delay: number) {
  if (pending) return;
  pending = true;
  setTimeout(() => idle(pump), delay);
}

function pump() {
  pending = false;
  if (!queue.size) return;
  const wait = SCROLL_SETTLE_MS - (performance.now() - lastScroll);
  if (wait > 0) {
    schedule(wait);
    return;
  }
  let next: Task | undefined;
  let best = Infinity;
  for (const task of queue) {
    const priority = task.priority();
    if (priority < best) {
      best = priority;
      next = task;
    }
  }
  if (!next) return;
  queue.delete(next);
  next.run();
  // Let the work paint before starting the next task.
  requestAnimationFrame(() => schedule(0));
}

function listen() {
  if (listening) return;
  listening = true;
  // Capture, so scrolling inside any container counts too.
  window.addEventListener(
    "scroll",
    () => {
      lastScroll = performance.now();
    },
    { passive: true, capture: true },
  );
}

/**
 * Queue work for an idle moment. Lower priority runs first; it is read when the queue picks its
 * next task, so a distance to the viewport stays current while the page scrolls. Returns a cancel
 * function.
 */
export function enqueuePreviewTask(run: () => void, priority: () => number = () => 0) {
  listen();
  const task: Task = { run, priority };
  queue.add(task);
  schedule(0);
  return () => {
    queue.delete(task);
  };
}

/** Distance from an element's center to the viewport's center, for ordering tasks. */
export function distanceToViewport(element: Element | null) {
  if (!element) return Infinity;
  const rect = element.getBoundingClientRect();
  return Math.abs(rect.top + rect.height / 2 - window.innerHeight / 2);
}
