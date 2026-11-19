import { BatteryMedium, Cpu, Database, Volume1 } from "lucide-react";
import type React from "react";

import { cn } from "@/lib/utils";

interface ProgressBarData {
  label: string;
  value: number;
  max: number;
  icon?: React.ReactNode;
}

const progressBarsData: ProgressBarData[] = [
  {
    label: "Battery",
    value: 25,
    max: 100,
    icon: (
      <BatteryMedium
        size={13}
        className="text-muted-foreground transition-colors group-hover/mobile:text-foreground"
      />
    ),
  },
  {
    label: "Volume",
    value: 50,
    max: 100,
    icon: (
      <Volume1
        size={13}
        className="text-muted-foreground transition-colors group-hover/mobile:text-foreground"
      />
    ),
  },
  {
    label: "Ram",
    value: 75,
    max: 100,
    icon: (
      <Cpu
        size={13}
        className="text-muted-foreground transition-colors group-hover/mobile:text-foreground"
      />
    ),
  },
  {
    label: "Storage",
    value: 90,
    max: 100,
    icon: (
      <Database
        size={13}
        className="text-muted-foreground transition-colors group-hover/mobile:text-foreground"
      />
    ),
  },
];

export default function MobileDetail({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid size-52 grid-cols-2 grid-rows-2 gap-3 rounded-xl border border-border bg-card p-4 font-sans text-card-foreground shadow-sm",
        className,
      )}
    >
      {progressBarsData.map((bar) => {
        const percentage = (bar.value / bar.max) * 100;

        return (
          <div
            key={`item-${bar.label}`}
            className="group/mobile relative flex flex-col-reverse overflow-hidden rounded-lg bg-muted"
          >
            <div className="w-full bg-muted-foreground/25" style={{ height: `${percentage}%` }} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {bar.icon && <div className="absolute left-2 top-2">{bar.icon}</div>}
              <p className="text-[13px] font-medium leading-none text-muted-foreground transition-colors group-hover/mobile:text-foreground">
                {bar.label}
              </p>
              <p className="mt-1 text-[13px] leading-none tabular-nums text-muted-foreground transition-colors group-hover/mobile:text-foreground">
                {percentage}%
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
