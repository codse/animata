"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils";

function useGridLayout() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ vertical: 0, horizontal: 0 });

  useLayoutEffect(() => {
    const updateLayout = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) {
        return;
      }
      setLayout({
        vertical: Math.floor(rect.height),
        horizontal: Math.floor(rect.width),
      });
    };

    updateLayout();

    // Can be debounced if needed
    window.addEventListener("resize", updateLayout);
    return () => window.removeEventListener("resize", updateLayout);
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

function Grid() {
  const {
    layout: { vertical, horizontal },
    containerRef,
  } = useGridLayout();

  const squares = useMemo(() => plotSquares(horizontal, vertical, size), [horizontal, vertical]);
  const [active, setActive] = useState(0);
  const timerRef = useRef<NodeJS.Timeout>(undefined);

  const onActivate = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    const set = () => {
      const next = squares[Math.floor(Math.random() * squares.length) % squares.length];
      setActive(next.x + next.y);
    };

    set();

    const cycleCount = 5;
    let count = 0;
    timerRef.current = setInterval(() => {
      if (count === cycleCount) {
        clearInterval(timerRef.current);
        setActive(0);
        return;
      }

      set();
      count++;
    }, 1000);
  }, [squares]);

  const cells = useMemo(() => {
    return squares.map(({ x, y }, i) => {
      let xPos = x;
      if (i % 2) {
        // Mirror the grid horizontally (50% of the time)
        xPos = horizontal - x - size;
      }

      const shouldHighlight = active - x === x || active - y === y;
      return (
        <button
          type="button"
          aria-label="Highlight grid path"
          key={`${x}-${y}`}
          style={{
            transform: `translate(${xPos}px, ${y}px)`,
          }}
          onMouseEnter={onActivate}
          onFocus={onActivate}
          className={boxClassName}
        >
          <div
            style={{
              transitionDelay: active ? `${x + y}ms` : "0ms",
            }}
            className={cn(
              "h-full w-full scale-90 rounded-sm bg-gray-400/30 opacity-0 transition-all duration-700",
              {
                "scale-100 opacity-100": shouldHighlight,
                "group-hover/cell:scale-100 group-hover/cell:opacity-100": !shouldHighlight,
              },
            )}
          />
        </button>
      );
    });
  }, [squares, horizontal, active, onActivate]);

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
          // The wrapper spans the grid, so it lets the pointer through; its children still take it.
          "pointer-events-none relative flex h-full items-center justify-center *:pointer-events-auto",
          contentClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}
