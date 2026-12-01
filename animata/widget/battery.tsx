"use client";

import { BatteryMediumIcon } from "lucide-react";
import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

export type BatteryProps = {
  className?: string;
  /** 0–100 */
  level?: number;
};

export default function Battery({ className, level = 50 }: BatteryProps) {
  const circumference = 2 * Math.PI * 40;
  const gap = ((100 - level) / 100) * circumference;
  const circleRef = useRef<SVGCircleElement>(null);

  // The ring starts empty and fills to the level, so the widget opens with its charge.
  useEffect(() => {
    const circle = circleRef.current;
    if (!circle) return;
    // Commit the empty ring before transitioning, or the browser skips straight to the end.
    circle.getBoundingClientRect();
    circle.style.transition = "stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)";
    circle.style.strokeDashoffset = String(gap);
  }, [gap]);

  return (
    <div
      className={cn(
        "relative flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-linear-to-br from-sky-600/90 to-sky-400/80 p-4 font-sans shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]",
        className,
      )}
    >
      <div className="relative size-14 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full" aria-hidden>
          <circle cx={50} cy={50} r={40} className="stroke-white/25" strokeWidth={8} fill="none" />
          <circle
            ref={circleRef}
            cx={50}
            cy={50}
            r={40}
            className="stroke-white motion-reduce:[transition:none!important]"
            strokeWidth={8}
            fill="none"
            strokeDashoffset={circumference}
            strokeDasharray={circumference}
            strokeLinecap="round"
            transform="rotate(-90 50 50)"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <BatteryMediumIcon className="text-white/90" size={22} strokeWidth={1.75} />
        </div>
      </div>

      <div className="mt-auto flex items-baseline gap-0.5 text-white">
        <span className="text-[34px] font-semibold leading-none tabular-nums tracking-tight">
          {level}
        </span>
        <span className="pb-1 text-[15px] font-medium leading-none">%</span>
      </div>
    </div>
  );
}
