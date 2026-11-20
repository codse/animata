"use client";

import DonutChart from "@/animata/graphs/donut-chart";

import { cn } from "@/lib/utils";

const DEFAULT_IMAGE =
  "https://plus.unsplash.com/premium_vector-1689096672037-98309fdc7f44?bg=FFFFFF&q=80&w=800&auto=format&fit=crop&ixlib=rb-4.0.3";

export type CalorieCounterProps = {
  className?: string;
  goal?: number;
  fulfilled?: number;
  /** @deprecated Use `avatarUrl` */
  image?: string;
  avatarUrl?: string;
  weekday?: string;
  dateLabel?: string;
};

export default function CalorieCounter({
  className,
  goal = 4000,
  fulfilled = 120,
  image,
  avatarUrl = image ?? DEFAULT_IMAGE,
  weekday = "Monday",
  dateLabel = "25 October",
}: CalorieCounterProps) {
  const progress = goal > 0 ? Math.min(100, (fulfilled / goal) * 100) : 0;

  return (
    <div
      className={cn(
        "flex h-52 w-[432px] shrink-0 gap-4 rounded-4xl [corner-shape:squircle] border-2 border-gray-200 bg-gray-100 p-4 font-sans shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:border-none dark:bg-slate-800",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-[15px] font-semibold leading-none text-foreground">
              {weekday}
            </p>
            <p className="mt-1 truncate text-[13px] leading-none text-gray-400">{dateLabel}</p>
          </div>
          <img
            alt=""
            src={avatarUrl}
            className="size-8 shrink-0 rounded-full object-cover"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = "https://avatar.vercel.sh/calorie";
            }}
          />
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 rounded-2xl [corner-shape:squircle] bg-gray-400/10 px-3 py-3 backdrop-blur-sm">
          <p className="text-[13px] leading-none text-foreground">Your goal</p>
          <p className="text-[15px] font-semibold leading-none tabular-nums text-orange-300">
            {goal.toLocaleString()} Cal
          </p>
        </div>
      </div>

      <div className="relative grid size-44 shrink-0 place-items-center">
        <DonutChart
          progress={progress}
          circleWidth={16}
          progressWidth={16}
          size={176}
          progressClassName="text-green-400 dark:text-cyan-300"
          className="col-start-1 row-start-1"
        />
        <div className="col-start-1 row-start-1 flex flex-col items-center text-center">
          <p className="text-[34px] font-semibold leading-none tabular-nums tracking-tight text-foreground">
            {fulfilled.toLocaleString()}
          </p>
          <p className="mt-1 text-[13px] leading-none text-gray-400 dark:text-gray-200">
            Cal today
          </p>
        </div>
      </div>
    </div>
  );
}
