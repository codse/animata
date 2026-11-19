import { BookOpen } from "lucide-react";

import { cn } from "@/lib/utils";

export type WeeklyProgressProps = {
  className?: string;
  author?: string;
  title?: string;
  percent?: number;
};

const DAYS = ["M", "T", "W", "TH", "F", "S", "SU"] as const;

export default function WeeklyProgress({
  className,
  author = "Chris Dixon",
  title = "Read Write Own",
  percent = 30,
}: WeeklyProgressProps) {
  return (
    <div
      className={cn(
        "flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-amber-50 p-4 font-sans shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-amber-950/40",
        className,
      )}
    >
      <div className="shrink-0">
        <p className="truncate text-[15px] font-semibold leading-none text-foreground">{title}</p>
        <p className="mt-1 truncate text-[13px] leading-none text-muted-foreground">{author}</p>
      </div>

      <div className="mt-3 inline-flex w-fit items-center gap-2 rounded-full border border-border bg-background/60 px-2 py-1">
        <BookOpen
          className="size-4 text-amber-600 dark:text-amber-400"
          strokeWidth={2}
          aria-hidden
        />
        <p className="text-[13px] font-medium tabular-nums leading-none text-foreground">
          {percent}%
        </p>
      </div>

      <div className="mt-3 flex flex-wrap justify-start gap-0.5">
        {DAYS.map((day, index) => (
          <div key={day} className="relative size-10 shrink-0">
            <svg
              width="40"
              height="40"
              viewBox="-25 -25 250 250"
              xmlns="http://www.w3.org/2000/svg"
              style={{ transform: "rotate(-90deg)" }}
              aria-hidden
            >
              <circle
                r="90"
                cx="100"
                cy="100"
                fill="transparent"
                className="stroke-border"
                strokeWidth="16px"
                strokeDasharray="565.48px"
                strokeDashoffset="0"
              />
              <circle
                r="90"
                cx="100"
                cy="100"
                className="stroke-amber-500"
                strokeWidth="16px"
                strokeLinecap="round"
                fill="transparent"
                strokeDasharray="565.48px"
                strokeDashoffset="565.48px"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="565.48"
                  to="118.692"
                  dur={`${0.5 + index * 0.1}s`}
                  fill="freeze"
                />
              </circle>
            </svg>
            <span
              className="absolute inset-0 flex items-center justify-center text-[13px] font-medium leading-none text-foreground animate-in fade-in fill-mode-both"
              style={{ animationDuration: `${0.5 + index * 0.1}s` }}
            >
              {day}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
