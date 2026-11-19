import { useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export default function Progress({ progress }: { progress: number }) {
  const [width, setWidth] = useState(0);

  const barWidth = 2;
  const gap = 2;

  const bars = Math.floor(width / (barWidth + gap));
  const containerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    setWidth(containerRef.current?.offsetWidth ?? 0);
  }, []);

  const [shouldUseValue, setShouldUseValue] = useState(false);

  useLayoutEffect(() => {
    const timeout = setTimeout(() => {
      // This is a hack to force the animation to run for the first time.
      // We can use framer-motion to achieve this but just keeping it simple for now.
      setShouldUseValue(true);
    }, 250);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative flex h-[12px] w-full min-w-4 flex-wrap gap-0.5 overflow-hidden"
    >
      {Array.from(Array(bars)).map((_, index) => {
        const highlight = shouldUseValue ? index / bars < progress / 100 : 0;
        return (
          <div
            className={cn("h-full w-[2px] rounded-full transition-all", {
              "bg-blue-500 duration-75 group-hover/progress:bg-blue-400 group-active/progress:bg-blue-400 dark:bg-blue-400 dark:group-hover/progress:bg-blue-300 dark:group-active/progress:bg-blue-300":
                highlight,
              "bg-muted-foreground/30 duration-300 group-hover/progress:scale-75 group-hover/progress:bg-muted-foreground/15 group-active/progress:scale-75 group-active/progress:bg-muted-foreground/15":
                !highlight,
            })}
            style={{
              transitionDelay: highlight ? `${index * 6}ms` : "0ms",
            }}
            key={`bar_${index}`}
          />
        );
      })}
    </div>
  );
}
