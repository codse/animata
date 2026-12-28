/**
 * Follows one pointer until it lifts. `move` gets the distance from where it started, once it has
 * gone further than a tap would; `end` hears whether it ever did.
 */
export function followPointer(
  start: { pointerId: number; clientX: number; clientY: number },
  move: (dx: number, dy: number) => void,
  end: (dragged: boolean) => void,
) {
  let dragged = false;
  const controller = new AbortController();
  const { signal } = controller;
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerId !== start.pointerId) return;
      const dx = event.clientX - start.clientX;
      const dy = event.clientY - start.clientY;
      if (Math.hypot(dx, dy) > 3) dragged = true;
      if (dragged) move(dx, dy);
    },
    { signal },
  );
  const finish = (event: PointerEvent) => {
    if (event.pointerId !== start.pointerId) return;
    controller.abort();
    end(dragged);
  };
  window.addEventListener("pointerup", finish, { signal });
  window.addEventListener("pointercancel", finish, { signal });
}
