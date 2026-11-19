import { Ban, Loader, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

const getColor = (count: number) => {
  const colors: { [key: number]: string } = {
    0: "bg-purple-400",
    1: "bg-pink-400",
    2: "bg-blue-400",
    3: "bg-muted",
  };
  return colors[count];
};

export default function StorageWidget({ className }: { className?: string }) {
  const columns = 7;
  const rows = 15;
  const storageData = Array.from({ length: rows }, (_, i) =>
    Array.from({ length: columns }, (_, j) => {
      if (i * columns + j + 1 <= 42) return 0;
      if (i * columns + j + 1 <= 54) return 1;
      if (i * columns + j + 1 <= 73) return 2;
      return 3;
    }),
  );

  return (
    <div
      className={cn(
        "flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-muted-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        className,
      )}
    >
      <div className="flex shrink-0 items-start justify-between">
        <div>
          <div className="flex items-baseline gap-1">
            <p className="text-[34px] font-semibold leading-none tabular-nums tracking-tight text-foreground">
              5.31
            </p>
            <p className="text-[13px] font-medium leading-none tabular-nums">/16 GB</p>
          </div>
          <div className="mt-1.5 flex items-center gap-1 text-[13px] leading-none tabular-nums">
            <Ban className="size-[13px] rotate-45" aria-hidden /> 28%
          </div>
        </div>
        <div className="relative">
          <Minus
            size={44}
            className="rotate-45 rounded-full border-4 border-muted pl-2 text-foreground"
          />
          <Loader className="absolute left-2 top-2 text-foreground" size={22} />
        </div>
      </div>
      <div className="mt-3 flex gap-1">
        {storageData.map((week, i) => (
          <div key={`week-${i}`} className="flex flex-col gap-1">
            {week.map((storageCount, j) => (
              <div
                key={`week-${i}-day-${j}`}
                className={cn("size-2 rounded-xs", getColor(storageCount))}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-auto flex justify-between text-[13px] font-semibold leading-none tabular-nums">
        <div className="flex gap-1">
          <p className="text-purple-400">5.90</p>|<p className="text-pink-400">2.15</p>|
          <p className="text-blue-400">2.59</p>
        </div>
        <div className="text-foreground">GB</div>
      </div>
    </div>
  );
}
