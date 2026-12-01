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

function plotSquares(width: number, height: number, size: number): { x: number; y: number }[] {
  const squares: { x: number; y: number }[] = [];

  const boundary = size * 2;
  const used = new Set<number>();

  for (let x = boundary; x < width / 2 - boundary; x += size) {
    for (let y = boundary; y < height - boundary; y += size) {
      // Custom logic to reduce the number of squares
      if (
        used.has(x + y + size) ||
        used.has(x + y - size) ||
        used.has(x + y + size * 4) ||
        used.has(x + y - size * 4)
      ) {
        continue;
      }

      used.add(x + y);
      squares.push({ x, y });
    }
  }
  return squares;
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
    return squares.map(({ x, y }, i) => {
      // Mirror every other square, so the grid spreads across the whole width.
      const xPos = i % 2 ? horizontal - x - size : x;
      const origin = pulse?.x === xPos && pulse.y === y;
      const distance = pulse ? Math.hypot(xPos - pulse.x, y - pulse.y) : 0;
      return (
        <button
          type="button"
          aria-label="Send a ripple from this square"
          aria-pressed={origin}
          key={`${x}-${y}`}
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
  }, [squares, horizontal, pulse]);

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
