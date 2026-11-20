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
        className="text-zinc-400 transition-colors group-hover/mobile:text-zinc-300"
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
        className="text-zinc-400 transition-colors group-hover/mobile:text-zinc-300"
      />
    ),
  },
  {
    label: "Ram",
    value: 75,
    max: 100,
    icon: (
      <Cpu size={13} className="text-zinc-400 transition-colors group-hover/mobile:text-zinc-300" />
    ),
  },
  {
    label: "Storage",
    value: 90,
    max: 100,
    icon: (
      <Database
        size={13}
        className="text-zinc-400 transition-colors group-hover/mobile:text-zinc-300"
      />
    ),
  },
];

export default function MobileDetail({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid size-52 grid-cols-2 grid-rows-2 gap-3 rounded-4xl [corner-shape:squircle] bg-zinc-900 p-4 font-sans shadow-[0_0_0_1px_rgb(255_255_255/0.06),inset_0_1px_0_rgb(255_255_255/0.06),0_16px_32px_-12px_rgb(0_0_0/0.35)]",
        className,
      )}
    >
      {progressBarsData.map((bar) => {
        const percentage = (bar.value / bar.max) * 100;

        return (
          <div
            key={`item-${bar.label}`}
            className="group/mobile relative flex flex-col-reverse overflow-hidden rounded-2xl [corner-shape:squircle] bg-zinc-800"
          >
            <div className="w-full bg-stone-700" style={{ height: `${percentage}%` }} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {bar.icon && <div className="absolute left-2 top-2">{bar.icon}</div>}
              <p className="text-[13px] font-medium leading-none text-zinc-400 transition-colors group-hover/mobile:text-zinc-300">
                {bar.label}
              </p>
              <p className="mt-1 text-[13px] leading-none tabular-nums text-zinc-400 transition-colors group-hover/mobile:text-zinc-300">
                {percentage}%
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
