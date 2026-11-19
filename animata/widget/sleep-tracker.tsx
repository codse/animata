"use client";
import BarChart from "@/animata/graphs/bar-chart";
import { cn } from "@/lib/utils";

interface ISleepTrackerProps {
  items: {
    progress: number;
    label: string;
    className?: string;
    containerClassName?: string;
  }[];
  image: string;
  className?: string;
}

export const testSleepTrackerProps: ISleepTrackerProps = {
  items: [
    {
      label: "A",
      progress: 45,
      className: "rounded-md dark:bg-blue-400/45 bg-blue-600/45",
    },
    {
      label: "B",
      progress: 25,
      className: "rounded-md dark:bg-blue-400/25 bg-blue-600/25",
    },
    {
      label: "C",
      progress: 15,
      className: "rounded-md dark:bg-blue-400/15 bg-blue-600/15",
    },
    {
      label: "B",
      progress: 10,
      className: "rounded-md dark:bg-blue-400/20 bg-blue-600/20",
    },
    {
      label: "C",
      progress: 15,
      className: "rounded-md dark:bg-blue-300/15 bg-blue-600/15",
    },
    {
      label: "D",
      progress: 30,
      className: "rounded-md dark:bg-blue-300/30 bg-blue-600/30",
    },
    {
      label: "E",
      progress: 70,
      className: "rounded-md dark:bg-blue-300/70 bg-blue-600/70",
    },
    {
      label: "A",
      progress: 45,
      className: "rounded-md dark:bg-blue-300/45 bg-blue-600/45",
    },
    {
      label: "B",
      progress: 10,
      className: "rounded-md dark:bg-blue-300/20 bg-blue-600/20",
    },
    {
      label: "C",
      progress: 15,
      className: "rounded-md dark:bg-blue-300/15 bg-blue-600/15",
    },
    {
      label: "B",
      progress: 10,
      className: "rounded-md dark:bg-blue-300/20 bg-blue-600/20",
    },
    {
      label: "B",
      progress: 10,
      className: "rounded-md dark:bg-blue-300/20 bg-blue-600/20",
    },
    {
      label: "B",
      progress: 10,
      className: "rounded-md dark:bg-blue-300/20 bg-blue-600/20",
    },
    {
      label: "C",
      progress: 85,
      className: "rounded-md dark:bg-blue-300/85 bg-blue-600/85",
    },
    {
      label: "D",
      progress: 90,
      className: "rounded-md dark:bg-blue-300/90 bg-blue-600/90",
    },
    {
      label: "E",
      progress: 15,
      className: "rounded-md dark:bg-blue-300/15 bg-blue-600/15",
    },
  ],
  image:
    "https://plus.unsplash.com/premium_photo-1675107359574-e3ba5f47a1a2?q=80&w=1287&auto=format&fit=crop&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D",
};

export default function SleepTracker({
  items = testSleepTrackerProps.items,
  image = testSleepTrackerProps.image,
  className,
}: ISleepTrackerProps) {
  return (
    <div
      className={cn(
        "flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between">
        <p className="text-[15px] font-semibold leading-none text-foreground">Sleep</p>
        <div
          className="flex size-[15px] items-center justify-center rounded-full bg-red-50 dark:bg-red-500/20"
          aria-hidden
        >
          <div className="size-2 rounded-full bg-red-500" />
        </div>
      </div>
      <img
        className="mt-3 h-16 w-full rounded-2xl [corner-shape:squircle] object-cover"
        src={image}
        alt="Sleep Tracker"
      />

      <BarChart className="mt-3" items={items} height={40} />
      <div className="mt-auto flex flex-row justify-between text-[13px] leading-none">
        <p className="text-primary opacity-70">Activity</p>
        <p className="text-muted-foreground">
          <span className="font-semibold tabular-nums text-foreground">32m</span> ago
        </p>
      </div>
    </div>
  );
}
