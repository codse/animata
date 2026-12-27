"use client";

import { useEffect, useRef } from "react";
import { LAUNCH_DAYS } from "@/lib/pro-launch";

/** How long a press stays open while the browser is on its way to the next page. */
const HOLD = 2500;
/** A slat is a spring: loose enough to swing past once when the pointer runs over it. */
const STIFFNESS = 210;
const DAMPING = 15;

/** `from` is a share of the width, because the button grows when its label changes. */
type Wave = { from: number; start: number; opening: boolean };

/**
 * Turns the button around it into blinds, with one slat for each day in the bar above. Slats turn
 * under the pointer and show the green behind them. A press opens them all from where it landed.
 * They stay open while `open`. At rest nothing is drawn, so the button is its plain self.
 */
export function ProBlinds({ open }: { open: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const setOpen = useRef<(open: boolean) => void>(undefined);

  useEffect(() => {
    const surface = canvas.current;
    const button = surface?.parentElement;
    const context = surface?.getContext("2d");
    if (!surface || !button || !context) return;

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const turn = new Float32Array(LAUNCH_DAYS);
    const speed = new Float32Array(LAUNCH_DAYS);
    let width = 0;
    let height = 0;
    let pointer: number | null = null;
    let wave: Wave | null = null;
    let held = false;
    let frame = 0;
    let last = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const measure = () => {
      const scale = Math.min(devicePixelRatio, 2);
      width = button.clientWidth;
      height = button.clientHeight;
      surface.width = Math.round(width * scale);
      surface.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    };

    /** How far the wave has run from the press, in pixels. It crosses the button in 0.4 seconds. */
    const reach = (now: number) => (wave ? ((now - wave.start) / 400) * width : 0);

    const goal = (x: number, now: number) => {
      if (wave && Math.abs(x - wave.from * width) < reach(now) === wave.opening) return 1;
      if (pointer === null) return 0;
      return 0.8 * Math.exp(-(((x - pointer) / (width * 0.075 + 18)) ** 2));
    };

    const draw = () => {
      const slat = width / LAUNCH_DAYS;
      context.clearRect(0, 0, width, height);
      context.fillStyle = getComputedStyle(surface).color;
      turn.forEach((value, i) => {
        const shown = slat * (1 - Math.min(1, Math.max(0, value)) * 0.94);
        // Closed slats overlap a little, or the green would show as hairlines between them.
        const overlap = value < 0.02 ? 0.5 : 0;
        context.fillRect((i + 0.5) * slat - shown / 2 - overlap, 0, shown + overlap * 2, height);
      });
    };

    const tick = (now: number) => {
      // Small, even steps keep the springs steady when a frame comes late.
      const steps = Math.ceil(Math.min(40, Math.max(1, now - last)) / 5);
      last = now;
      let moving = 0;
      for (let step = 0; step < steps; step++) {
        moving = 0;
        for (let i = 0; i < LAUNCH_DAYS; i++) {
          const to = goal(((i + 0.5) * width) / LAUNCH_DAYS, now);
          speed[i] += ((to - turn[i]) * STIFFNESS - speed[i] * DAMPING) * 0.005;
          turn[i] += speed[i] * 0.005;
          moving = Math.max(moving, Math.abs(to - turn[i]), Math.abs(speed[i]) * 0.05);
        }
      }
      const running = wave !== null && reach(now) < width;
      if (wave && !wave.opening && !running) wave = null;
      draw();
      if (moving > 0.004 || running) {
        frame = requestAnimationFrame(tick);
        return;
      }
      frame = 0;
      if (!wave && pointer === null) surface.hidden = true;
    };

    const wake = () => {
      if (still.matches) {
        const all = wave?.opening ?? false;
        turn.fill(all ? 1 : 0);
        speed.fill(0);
        measure();
        draw();
        surface.hidden = !all;
        return;
      }
      if (frame) return;
      if (surface.hidden) {
        measure();
        surface.hidden = false;
      }
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const start = (from: number, opening: boolean) => {
      if (wave?.opening === opening) return;
      wave = { from, start: performance.now(), opening };
      wake();
    };
    const share = (x: number | null) => (x === null ? 0.5 : x / button.clientWidth);
    const close = () => {
      if (!held && wave?.opening) start(wave.from, false);
      wake();
    };

    const onMove = (event: PointerEvent) => {
      pointer = event.clientX - button.getBoundingClientRect().left;
      wake();
    };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      onMove(event);
      start(share(pointer), true);
    };
    const onLeave = () => {
      pointer = null;
      close();
    };
    const release = () => {
      clearTimeout(timer);
      held = false;
      close();
    };
    const onClick = (event: MouseEvent) => {
      // A key press has no place on the button, so it opens from the middle.
      const key = event.detail === 0;
      start(share(key ? null : pointer), true);
      held = true;
      clearTimeout(timer);
      timer = setTimeout(release, HOLD);
    };
    // Back from the next page, the browser may show this one as it was left.
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      pointer = null;
      release();
    };

    setOpen.current = (next) => {
      clearTimeout(timer);
      held = next;
      // A disabled button gets no pointer events, so it can't tell when the pointer leaves.
      if (next) {
        start(share(pointer), true);
        pointer = null;
      } else close();
    };

    const onMotion = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      wake();
    };

    const resize = new ResizeObserver(() => {
      if (surface.hidden) return;
      measure();
      draw();
    });
    resize.observe(button);
    button.addEventListener("pointerenter", onMove);
    button.addEventListener("pointermove", onMove);
    button.addEventListener("pointerdown", onDown);
    button.addEventListener("pointerleave", onLeave);
    button.addEventListener("pointercancel", onLeave);
    button.addEventListener("click", onClick);
    addEventListener("pageshow", onShow);
    still.addEventListener("change", onMotion);
    return () => {
      setOpen.current = undefined;
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      resize.disconnect();
      button.removeEventListener("pointerenter", onMove);
      button.removeEventListener("pointermove", onMove);
      button.removeEventListener("pointerdown", onDown);
      button.removeEventListener("pointerleave", onLeave);
      button.removeEventListener("pointercancel", onLeave);
      button.removeEventListener("click", onClick);
      removeEventListener("pageshow", onShow);
      still.removeEventListener("change", onMotion);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setOpen.current?.(true);
    return () => setOpen.current?.(false);
  }, [open]);

  return <canvas ref={canvas} hidden className="pro-blinds" />;
}
