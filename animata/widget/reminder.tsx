import { ArrowRight, BellIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type ReminderBucket = {
  label: string;
  count: number;
  /** Tailwind classes for the bucket chip (e.g. `bg-violet-200 dark:bg-violet-500/35`). */
  className?: string;
};

export type ReminderProps = {
  className?: string;
  title?: string;
  buckets?: ReminderBucket[];
  /** Next commitment — the primary glance line. */
  nextLabel?: string;
};

const DEFAULT_BUCKETS: ReminderBucket[] = [
  { label: "Work", count: 2, className: "bg-violet-200 dark:bg-violet-500/35" },
  { label: "Home", count: 3, className: "bg-emerald-200 dark:bg-emerald-500/35" },
];

export default function Reminder({
  className,
  title = "Today",
  buckets = DEFAULT_BUCKETS,
  nextLabel = "Meeting in 30 min",
}: ReminderProps) {
  return (
    <div
      className={cn(
        "flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between">
        <p className="text-[15px] font-semibold leading-none text-foreground">{title}</p>
        <BellIcon className="size-[15px] text-muted-foreground" strokeWidth={2} aria-hidden />
      </div>

      <div className="mt-3 flex items-stretch justify-between gap-2">
        {buckets.slice(0, 2).map((bucket) => (
          <div
            key={bucket.label}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-2xl [corner-shape:squircle] px-2 py-3",
              bucket.className,
            )}
          >
            <span className="text-[22px] font-normal leading-none tabular-nums tracking-tight text-foreground">
              {bucket.count}
            </span>
            <span className="w-full truncate border-t border-border/60 pt-1.5 text-center text-[13px] font-medium leading-none text-muted-foreground">
              {bucket.label}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-auto flex items-start gap-1.5 text-foreground">
        <ArrowRight className="mt-0.5 size-[15px] shrink-0 text-muted-foreground" aria-hidden />
        <p className="line-clamp-2 text-[15px] font-medium leading-snug">{nextLabel}</p>
      </div>
    </div>
  );
}
