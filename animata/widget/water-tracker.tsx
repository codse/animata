"use client";

import { Droplet } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";

export type WaterTrackerProps = {
  className?: string;
  dailyGoal?: number;
  sipMl?: number;
  defaultIntake?: number;
  intake?: number;
  onIntakeChange?: (ml: number) => void;
};

export default function WaterTracker({
  className,
  dailyGoal = 2000,
  sipMl = 250,
  defaultIntake = 750,
  intake: controlledIntake,
  onIntakeChange,
}: WaterTrackerProps) {
  const [internalIntake, setInternalIntake] = useState(defaultIntake);
  const intake = controlledIntake ?? internalIntake;
  const atGoal = intake >= dailyGoal;
  const progress = Math.min(100, (intake / dailyGoal) * 100);

  const addWater = () => {
    if (atGoal) return;
    const next = Math.min(dailyGoal, intake + sipMl);
    if (controlledIntake === undefined) {
      setInternalIntake(next);
    }
    onIntakeChange?.(next);
  };

  return (
    <div
      className={cn(
        "relative flex size-52 overflow-hidden rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        className,
      )}
    >
      <div className="mr-10 flex min-w-0 flex-1 flex-col">
        <div className="flex shrink-0 items-center justify-between">
          <p className="text-[15px] font-semibold leading-none text-foreground">Water</p>
          <Droplet className="size-[15px] text-muted-foreground" strokeWidth={2} aria-hidden />
        </div>

        <div className="mt-3 flex flex-col gap-1">
          <p className="text-[22px] font-normal leading-none tabular-nums tracking-tight text-foreground">
            {intake.toLocaleString()}
            <span className="text-[13px] font-medium text-muted-foreground"> ml</span>
          </p>
          <p className="text-[13px] leading-none text-muted-foreground">
            of {dailyGoal.toLocaleString()} ml today
          </p>
        </div>

        <button
          type="button"
          onClick={addWater}
          disabled={atGoal}
          className={cn(
            "touch-manipulation mt-auto min-h-11 w-full rounded-full text-[15px] font-medium leading-none transition-transform",
            atGoal
              ? "cursor-not-allowed bg-muted text-muted-foreground"
              : "bg-sky-600 text-white hover:scale-[1.02] active:scale-[0.98]",
          )}
        >
          +{sipMl} ml
        </button>
      </div>

      <div
        className="absolute inset-y-0 right-0 w-10 border-l border-border bg-muted/30"
        aria-hidden
      >
        <div
          className="absolute inset-x-0 bottom-0 bg-linear-to-t from-sky-600 to-sky-400 transition-[height] duration-300 ease-out"
          style={{ height: `${progress}%` }}
        />
      </div>
    </div>
  );
}
