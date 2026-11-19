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
        "relative size-52 overflow-hidden rounded-xl border border-border bg-card font-sans text-card-foreground shadow-sm",
        className,
      )}
    >
      <div className="absolute right-2 z-10 h-28 w-5 bg-foreground/10">
        <div className="absolute -bottom-2 z-0 h-4 w-full rotate-45 bg-card" />
      </div>

      <div className="flex h-full flex-col">
        <div className="relative shrink-0 bg-muted px-4 pb-2.5 pt-4">
          <div className="absolute right-2 top-0 flex h-full w-5 justify-center">
            <div className="z-20 w-0.5 bg-muted" />
          </div>
          <p className="text-[13px] font-medium leading-none text-muted-foreground">{headline}</p>
          <p className="mt-1 text-[22px] font-normal leading-none tabular-nums tracking-tight">
            {arrivalTime}
          </p>
        </div>

        <div className="flex min-h-0 flex-1 flex-col border-t-2 border-t-border bg-card px-4 pb-4 pt-2">
          <p className="shrink-0 text-[13px] font-medium leading-none text-amber-600 dark:text-amber-300">
            {status}
          </p>

          <div className="relative mx-0.5 mb-5 mt-4 shrink-0 bg-muted">
            <div className="absolute left-0 top-1/2 size-3 -translate-y-1/2 rounded-full bg-amber-400 dark:bg-amber-300" />
            <div className="absolute right-0 top-1/2 z-10 size-3 -translate-y-1/2 rounded-full bg-muted-foreground/40" />
            <div
              className="relative h-0.5 bg-amber-400 transition-[width] duration-500 ease-in-out dark:bg-amber-300"
              style={{ width: `${clamped}%` }}
            >
              <TruckIcon className="absolute right-0 top-1/2 z-50 size-8 -translate-y-1/2 translate-x-1/2 rounded-full bg-amber-400 p-1.5 text-amber-950 dark:bg-amber-300 dark:text-amber-950" />
            </div>
          </div>

          <div className="mt-auto flex items-start gap-1.5">
            <LocateIcon
              className="mt-0.5 size-4 shrink-0 text-muted-foreground"
              strokeWidth={2}
              aria-hidden
            />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-semibold leading-tight text-foreground">
                {location}
              </p>
              <p className="mt-0.5 text-[13px] leading-none tabular-nums text-muted-foreground">
                {timeAgo} ago
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
