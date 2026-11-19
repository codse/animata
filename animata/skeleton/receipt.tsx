import { Building, DollarSign } from "lucide-react";

import { cn } from "@/lib/utils";

const rows = [
  ["w-1/2", "w-4"],
  ["w-3/4", "w-5"],
  ["w-1/2", "w-4"],
  ["w-3/4", "w-5"],
  ["w-3/5", "w-8"],
];

export default function Receipt() {
  return (
    <div className="flex size-52 flex-col gap-2 rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06] transition-shadow">
      <div className="mb-1 flex justify-between border-b pb-3">
        <Building className="size-6 text-muted-foreground" />
        <DollarSign className="size-6 text-blue-600 dark:text-blue-400" />
      </div>

      {rows.map(([label, value], i) => (
        <div key={`row-${i}`} className="flex w-full justify-between gap-2">
          <div className={cn("h-2 rounded-md bg-muted", label)} />
          <div className={cn("h-2 rounded-md bg-muted", value)} />
        </div>
      ))}

      <span className="mt-auto inline-block w-fit rounded-md bg-blue-600 px-2 py-1 text-center text-[13px] font-semibold leading-none text-white">
        Receipt
      </span>
    </div>
  );
}
