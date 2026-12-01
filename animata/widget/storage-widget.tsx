import { Ban, Loader, Minus } from "lucide-react";

import { cn } from "@/lib/utils";

import "./storage-widget.css";

const getColor = (count: number) => {
  const colors: { [key: number]: string } = {
    0: "bg-purple-400",
    1: "bg-pink-400",
    2: "bg-blue-400",
    3: "bg-gray-600",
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
        "storage-widget flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-zinc-800 p-4 font-sans text-gray-400 shadow-[0_0_0_1px_rgb(255_255_255/0.06),inset_0_1px_0_rgb(255_255_255/0.06),0_16px_32px_-12px_rgb(0_0_0/0.35)]",
        className,
      )}
    >
      <div className="flex shrink-0 items-start justify-between">
        <div>
          <div className="flex items-baseline gap-1">
            <p className="text-[34px] font-semibold leading-none tabular-nums tracking-tight text-white">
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
            className="rotate-45 rounded-full border-4 border-black pl-2 text-white"
          />
          <Loader className="absolute left-2 top-2 text-white" size={22} />
        </div>
      </div>
      {/* Pointing at a cell lights every cell of its kind and its total; the rest dim. */}
      <div className="mt-3 flex gap-1">
        {storageData.map((week, i) => (
          <div key={`week-${i}`} className="flex flex-col gap-1">
            {week.map((storageCount, j) => (
              <div
                key={`week-${i}-day-${j}`}
                data-storage-kind={storageCount}
                className={cn("storage-widget-cell size-2 rounded-xs", getColor(storageCount))}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-auto flex justify-between text-[13px] font-semibold leading-none tabular-nums text-gray-600">
        <div className="flex gap-1">
          <p data-storage-kind={0} className="storage-widget-cell text-purple-400">
            5.90
          </p>
          |
          <p data-storage-kind={1} className="storage-widget-cell text-pink-400">
            2.15
          </p>
          |
          <p data-storage-kind={2} className="storage-widget-cell text-blue-400">
            2.59
          </p>
        </div>
        <div className="text-gray-300">GB</div>
      </div>
    </div>
  );
}
