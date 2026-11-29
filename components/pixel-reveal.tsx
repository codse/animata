"use client";

import { type ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";

const CELL = 14;

/** The color behind the element: the first ancestor with an opaque background. */
function backdropColor(element: HTMLElement) {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const color = getComputedStyle(node).backgroundColor;
    if (!/rgba\([^)]*,\s*0\)|transparent/.test(color)) return color;
  }
  return "white";
}

const DURATION = 900;
/** How much of each cell's start time comes from its position (the sweep) versus noise. */
const SWEEP = 0.65;

/**
 * Covers its content with square pixels in the page's background color, then clears them in a
 * left-to-right sweep with some noise once the content scrolls into view. The cover is added on
 * the client only, so without JavaScript, or with reduced motion, the content simply shows.
 */
export function PixelReveal({
  children,
  className,
  as: Tag = "div",
  ...rest
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section";
} & React.HTMLAttributes<HTMLElement>) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  // Cover before the first paint, so the content never flashes before the reveal.
  useLayoutEffect(() => {
    const node = root.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    node.style.setProperty("--pixel-cover", backdropColor(node));
    node.setAttribute("data-pixel-cover", "");
  }, []);

  useEffect(() => {
    const node = root.current;
    const surface = canvas.current;
    if (!node || !surface || !node.hasAttribute("data-pixel-cover")) return;
    let frame = 0;

    const reveal = () => {
      const context = surface.getContext("2d");
      if (!context) {
        node.removeAttribute("data-pixel-cover");
        return;
      }
      const { width, height } = node.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      surface.width = Math.ceil(width * dpr);
      surface.height = Math.ceil(height * dpr);
      context.scale(dpr, dpr);
      context.fillStyle = backdropColor(node);
      context.fillRect(0, 0, width, height);
      node.setAttribute("data-pixel-revealing", "");

      const columns = Math.ceil(width / CELL);
      const rows = Math.ceil(height / CELL);
      const cells = Array.from({ length: columns * rows }, (_, index) => {
        const x = index % columns;
        const y = Math.floor(index / columns);
        const sweep = (x / columns) * 0.8 + (y / rows) * 0.2;
        return { x, y, at: (sweep * SWEEP + Math.random() * (1 - SWEEP)) * DURATION };
      }).sort((a, b) => a.at - b.at);

      let next = 0;
      const start = performance.now();
      const step = (now: number) => {
        const elapsed = now - start;
        while (next < cells.length && cells[next].at <= elapsed) {
          const { x, y } = cells[next++];
          context.clearRect(x * CELL, y * CELL, CELL, CELL);
        }
        if (next < cells.length) frame = requestAnimationFrame(step);
        else {
          node.removeAttribute("data-pixel-cover");
          node.removeAttribute("data-pixel-revealing");
        }
      };
      frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        reveal();
      },
      { threshold: 0.35 },
    );
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <Tag
      ref={root as React.RefObject<HTMLDivElement>}
      className={cn("pixel-reveal", className)}
      {...rest}
    >
      {children}
      <canvas ref={canvas} className="pixel-reveal-canvas" />
    </Tag>
  );
}
