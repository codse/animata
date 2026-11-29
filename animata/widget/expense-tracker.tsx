"use client";
import { WalletIcon } from "lucide-react";
import { useMemo } from "react";

import { cn } from "@/lib/utils";

interface SpendingItem {
  day: string;
  amount: number;
}

interface SpendingDetailsProps {
  spending: SpendingItem[];
  className?: string;
}
export const spendingTrackerProps: SpendingDetailsProps = {
  spending: [
    { day: "M", amount: 700 },
    { day: "T", amount: 160 },
    { day: "W", amount: 500 },
    { day: "T", amount: 300 },
    { day: "F", amount: 1280 },
    { day: "Sa", amount: 200 },
    { day: "Su", amount: 600 },
  ],
};

export default function ExpenseTracker({
  spending = spendingTrackerProps.spending,
  className,
}: SpendingDetailsProps) {
  const totalSpending = spending.reduce((acc, item) => acc + item.amount, 0);
  const periodLabel = useMemo(() => {
    const now = new Date();
    return `${now.toLocaleString("default", { month: "long" })} ${now.getFullYear()}`;
  }, []);

  return (
    <div
      className={cn(
        "flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between">
        <p className="text-[15px] font-semibold leading-none text-foreground">{periodLabel}</p>
        <WalletIcon className="size-[15px] text-muted-foreground" strokeWidth={2} aria-hidden />
      </div>
      <div className="group/expense mt-3 flex flex-1 items-end justify-between">
        {spending.map((item, index) => (
          <div
            key={index}
            className="flex cursor-pointer flex-col items-center transition-opacity hover:!opacity-100 group-hover/expense:opacity-50"
          >
            <div className="mb-1 text-[13px] leading-none text-muted-foreground">{item.day}</div>
            <div
              className="h-20 w-3 rounded-full bg-muted"
              style={{
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                className="fill absolute bottom-0 left-0 bg-blue-500 transition-all"
                style={{
                  height: `${(item.amount / totalSpending) * 100}%`,
                  width: "100%",
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex shrink-0 items-baseline justify-between gap-2">
        <p className="text-[13px] leading-none text-muted-foreground">This week</p>
        <p className="text-[22px] font-normal leading-none tabular-nums tracking-tight text-foreground">
          ${Intl.NumberFormat().format(totalSpending)}
        </p>
      </div>
    </div>
  );
}
