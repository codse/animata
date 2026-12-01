"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import "./interactive-grid.css";

function useGridLayout() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ vertical: 0, horizontal: 0 });

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    // Layout size, not on-screen size, so a scaled ancestor does not shrink the grid.
    const updateLayout = () => {
      setLayout({
        vertical: container.clientHeight,
        horizontal: container.clientWidth,
      });
    };

    updateLayout();

    const observer = new ResizeObserver(updateLayout);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return {
    layout,
    containerRef,
  };
}

/** A small seeded random source (mulberry32), so the scatter is the same on every render. */
function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Scatter squares on a `size` grid with Poisson-disc spacing: cells are visited in a seeded
 * random order and kept only if no kept square lies within `spacing` cells. The result looks
 * random but never clumps or leaves large holes.
 */
function plotSquares(
  width: number,
  height: number,
  size: number,
  { spacing = 2.5, seed = 7 } = {},
): { x: number; y: number }[] {
  const margin = size;
  const columns = Math.floor((width - margin * 2) / size);
  const rows = Math.floor((height - margin * 2) / size);
  if (columns <= 0 || rows <= 0) return [];

  const random = seededRandom(seed);
  const order = Array.from({ length: columns * rows }, (_, i) => i);
  // Fisher-Yates shuffle with the seeded source.
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const kept: { column: number; row: number }[] = [];
  const reach = Math.ceil(spacing);
  const grid = new Map<number, true>();
  for (const cell of order) {
    const column = cell % columns;
    const row = Math.floor(cell / columns);
    let clear = true;
    for (let dy = -reach; dy <= reach && clear; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        if (Math.hypot(dx, dy) < spacing && grid.has((row + dy) * columns + column + dx)) {
          clear = false;
          break;
        }
      }
    }
    if (!clear) continue;
    grid.set(row * columns + column, true);
    kept.push({ column, row });
  }

  return kept
    .sort((a, b) => a.row - b.row || a.column - b.column)
    .map(({ column, row }) => ({ x: margin + column * size, y: margin + row * size }));
}

const size = 24; // h-6
const boxClassName =
  "absolute h-6 w-6 rounded-md bg-transparent p-px border border-gray-400/30 border-box group/cell ";

type Pulse = { x: number; y: number; id: number };

function Grid() {
  const {
    layout: { vertical, horizontal },
    containerRef,
  } = useGridLayout();

  const squares = useMemo(() => plotSquares(horizontal, vertical, size), [horizontal, vertical]);
  // The last square clicked: it stays lit, and a ripple runs out from it across the grid.
  const [pulse, setPulse] = useState<Pulse | null>(null);

  const cells = useMemo(() => {
    return squares.map(({ x: xPos, y }) => {
      const origin = pulse?.x === xPos && pulse.y === y;
      const distance = pulse ? Math.hypot(xPos - pulse.x, y - pulse.y) : 0;
      return (
        <button
          type="button"
          aria-label="Send a ripple from this square"
          aria-pressed={origin}
          key={`${xPos}-${y}`}
          style={{ transform: `translate(${xPos}px, ${y}px)` }}
          onClick={() => setPulse({ x: xPos, y, id: (pulse?.id ?? 0) + 1 })}
          className={boxClassName}
        >
          <div
            // A new key restarts the ripple on every click, even on the same square.
            key={pulse && !origin ? pulse.id : undefined}
            style={
              pulse && !origin ? { animationDelay: `${Math.round(distance * 1.6)}ms` } : undefined
            }
            className={cn(
              "h-full w-full scale-90 rounded-sm bg-gray-400/30 opacity-0 transition-[opacity,scale] duration-300 group-hover/cell:scale-100 group-hover/cell:opacity-100",
              origin && "scale-100 bg-indigo-500/70 opacity-100 dark:bg-indigo-300/70",
              pulse && !origin && "interactive-grid-ripple bg-indigo-500/50 dark:bg-indigo-300/50",
            )}
          />
        </button>
      );
    });
  }, [squares, pulse]);

  return (
    <div
      ref={containerRef}
      className={cn("absolute inset-0 h-full max-h-96 w-full", {
        "top-1/4": vertical > 96 * 4, // 96 * 4 is the height of the grid
      })}
    >
      {cells}
    </div>
  );
}

export default function InteractiveGrid({
  children,
  className,
  contentClassName,
}: {
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
}) {
  return (
    <div
      className={cn(
        "storybook-fix relative h-full w-full overflow-hidden rounded-xl bg-linear-135 from-[rgb(200,215,255)] to-[rgb(214,222,255)] dark:from-[rgb(16,20,44)] dark:to-[rgb(26,30,64)]",
        className,
      )}
    >
      <Grid />
      <div
        className={cn(
          // The content spans the grid, so the pointer passes through to the squares; only links,
          // buttons and fields inside it take the pointer.
          "pointer-events-none relative flex h-full items-center justify-center [&_:is(a,button,input,select,textarea,label)]:pointer-events-auto",
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
