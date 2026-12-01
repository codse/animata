"use client";

import { LocateIcon, TruckIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type DeliveryCardProps = {
  className?: string;
  progress?: number;
  arrivalTime?: string;
  location?: string;
  timeAgo?: string;
  /** Demo-only: animates progress on an interval. */
  simulateProgress?: boolean;
};

export default function DeliveryCard({
  className,
  progress = 42,
  arrivalTime = "09:26",
  location = "Pokhara",
  timeAgo = "30 min",
  simulateProgress = false,
}: DeliveryCardProps) {
  const [demoProgress, setDemoProgress] = useState(0);
  // The bar starts empty and the truck drives out to the current progress.
  const [arrived, setArrived] = useState(false);
  const simulateRef = useRef(simulateProgress);

  if (simulateProgress !== simulateRef.current) {
    simulateRef.current = simulateProgress;
    if (simulateProgress) {
      setDemoProgress(progress);
    }
  }

  const displayProgress = simulateProgress ? demoProgress : progress;
  const clamped = Math.min(100, Math.max(0, displayProgress));
  const status = clamped <= 0 ? "Processing" : clamped >= 100 ? "Delivered" : "In transit";
  const headline = clamped >= 100 ? "Arrived" : "Arrives today";

  useEffect(() => {
    const frame = requestAnimationFrame(() => setArrived(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!simulateProgress) return;
    const id = setInterval(() => {
      setDemoProgress((current) => {
        if (current >= 100) return 0;
        return Math.min(100, current + 30);
      });
    }, 3000);
    return () => clearInterval(id);
  }, [simulateProgress]);

  return (
    <div
      className={cn(
        "relative flex size-52 flex-col overflow-hidden rounded-4xl [corner-shape:squircle] border border-zinc-900/50 bg-zinc-700 p-4 font-sans text-white shadow-[0_0_0_1px_rgb(255_255_255/0.06),inset_0_1px_0_rgb(255_255_255/0.06),0_16px_32px_-12px_rgb(0_0_0/0.35)] dark:border-zinc-950 dark:bg-zinc-800",
        className,
      )}
    >
      <div
        className="absolute inset-x-0 top-0 h-16 border-b-2 border-b-zinc-900/80 bg-zinc-600 dark:border-b-zinc-950 dark:bg-zinc-700"
        aria-hidden
      >
        <div className="absolute right-2 top-0 flex h-full w-5 justify-center">
          <div className="z-20 w-0.5 bg-zinc-600 dark:bg-zinc-700" />
        </div>
      </div>
      <div className="absolute right-2 top-0 z-10 h-28 w-5 bg-white/30" aria-hidden>
        <div className="absolute -bottom-2 z-0 h-4 w-full rotate-45 bg-zinc-700 dark:bg-zinc-800" />
      </div>

      <div className="relative shrink-0">
        <p className="text-[13px] font-medium leading-none text-white/85">{headline}</p>
        <p className="mt-1 text-[22px] font-normal leading-none tabular-nums tracking-tight">
          {arrivalTime}
        </p>
      </div>

      <p className="relative mt-5 shrink-0 text-[13px] font-medium leading-none text-amber-400 dark:text-amber-300">
        {status}
      </p>

      <div className="relative mx-0.5 mt-4 shrink-0 bg-zinc-500 dark:bg-zinc-600">
        <div className="absolute left-0 top-1/2 size-3 -translate-y-1/2 rounded-full bg-amber-400 dark:bg-amber-300" />
        <div className="absolute right-0 top-1/2 z-10 size-3 -translate-y-1/2 rounded-full bg-zinc-600 dark:bg-zinc-700" />
        <div
          className="relative h-0.5 bg-amber-400 transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:bg-amber-300"
          style={{ width: `${arrived ? clamped : 0}%` }}
        >
          <TruckIcon className="absolute right-0 top-1/2 z-50 size-8 -translate-y-1/2 translate-x-1/2 rounded-full bg-amber-400 p-1.5 text-amber-950 dark:bg-amber-300 dark:text-amber-950" />
        </div>
      </div>

      <div className="relative mt-auto flex items-start gap-1.5">
        <LocateIcon
          className="mt-0.5 size-4 shrink-0 text-zinc-400 dark:text-zinc-500"
          strokeWidth={2}
          aria-hidden
        />
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold leading-tight text-white">{location}</p>
          <p className="mt-0.5 text-[13px] leading-none tabular-nums text-zinc-400 dark:text-zinc-500">
            {timeAgo} ago
          </p>
        </div>
      </div>
    </div>
  );
}
