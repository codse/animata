import { CarFront, Utensils } from "lucide-react";

import ExpenseTracker, { spendingTrackerProps } from "@/animata/widget/expense-tracker";
import { cn } from "@/lib/utils";

function BentoCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative h-full w-full overflow-hidden rounded-xl p-6", className)}>
      {children}
    </div>
  );
}

function FeatureOne() {
  return (
    <BentoCard className="p-0 sm:row-span-2">
      <ExpenseTracker {...spendingTrackerProps} className="size-full min-h-52 min-w-52" />
    </BentoCard>
  );
}

function FeatureTwo() {
  return (
    <BentoCard className="flex flex-col gap-2 border bg-card text-card-foreground shadow-sm">
      <span className="text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
        Total income
      </span>
      <div className="text-[34px] font-semibold leading-none tabular-nums tracking-tight text-green-600 dark:text-green-400">
        $7,000
      </div>
    </BentoCard>
  );
}

function FeatureThree() {
  return (
    <BentoCard className="flex flex-col gap-2 border bg-card text-card-foreground shadow-sm">
      <span className="text-[13px] font-medium uppercase tracking-wide text-muted-foreground">
        Top categories
      </span>
      <div className="flex w-full items-center gap-2">
        <Utensils size={16} className="text-foreground" />
        <span className="text-[15px] text-foreground">Food</span>
        <span className="ml-auto text-[15px] font-medium tabular-nums text-red-600 dark:text-red-400">
          $2,000
        </span>
      </div>
      <div className="flex w-full items-center gap-2">
        <CarFront size={16} className="text-foreground" />
        <span className="text-[15px] text-foreground">Transport</span>
        <span className="ml-auto text-[15px] font-medium tabular-nums text-red-600 dark:text-red-400">
          $1,000
        </span>
      </div>
    </BentoCard>
  );
}

export default function Three() {
  return (
    <div className="grid w-fit min-w-0 grid-cols-1 grid-rows-1 gap-4 sm:grid-cols-2 sm:grid-rows-2">
      <FeatureOne />
      <FeatureTwo />
      <FeatureThree />
    </div>
  );
}
