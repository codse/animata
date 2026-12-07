"use client";

import { useCallback, useRef } from "react";

import { useMousePosition } from "@/hooks/use-mouse-position";

import "./cursor-tracker.css";

export default function CursorTracker() {
  const divRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);

  const update = useCallback(({ x, y }: { x: number; y: number }) => {
    // We need to offset the position to center the info div
    const offsetX = (infoRef.current?.offsetWidth || 0) / 2;
    const offsetY = (infoRef.current?.offsetHeight || 0) / 2;

    // Use CSS variables to position the info div instead of state to avoid re-renders
    infoRef.current?.style.setProperty("--x", `${x - offsetX}px`);
    infoRef.current?.style.setProperty("--y", `${y - offsetY}px`);
  }, []);

  useMousePosition(divRef, update);

  return (
    <div
      ref={divRef}
      className="group/cursor relative w-72 cursor-none rounded-xl bg-violet-50 p-6 text-violet-800 shadow-sm dark:bg-violet-950 dark:text-violet-200"
    >
      {/* Actual content */}
      <h3 className="mb-2 text-lg font-semibold leading-tight">
        Elevate your design with <span className="underline decoration-wavy">Animata</span>
      </h3>
      <div className="mb-6 text-[15px] opacity-80">
        Move your mouse over the box to reveal the text and the cursor position.
      </div>

      {/* Cursor tracker */}
      <div
        ref={infoRef}
        style={{
          transform: "translate(var(--x), var(--y))",
        }}
        className="pointer-events-none absolute left-0 top-0 z-50"
      >
        {/* A dot appears under the cursor, then unfurls into the label; it folds back on leave. */}
        <div className="cursor-tracker-pill whitespace-nowrap rounded-full bg-accent px-3 py-1.5 text-[13px] font-medium text-accent-foreground">
          <span className="cursor-tracker-label">Read more &rarr;</span>
        </div>
      </div>
    </div>
  );
}
