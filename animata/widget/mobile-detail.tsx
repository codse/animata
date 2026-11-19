import { BatteryMedium, Cpu, Database, Volume1 } from "lucide-react";
import type React from "react";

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
        size={10}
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
        size={10}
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
        size={10}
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
        size={10}
        className="text-muted-foreground transition-colors group-hover/mobile:text-foreground"
      />
    ),
  },
];

export default function MobileDetail() {
  return (
    <div className="grid size-52 grid-cols-2 grid-rows-2 gap-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-sm">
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
              <p className="text-xs font-medium text-muted-foreground transition-colors group-hover/mobile:text-foreground">
                {bar.label}
              </p>
              <p className="text-[10px] font-medium text-muted-foreground transition-colors group-hover/mobile:text-foreground">
                {percentage}%
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
