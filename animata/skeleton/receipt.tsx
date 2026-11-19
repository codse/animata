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
    <div className="flex size-52 flex-col gap-2 rounded-xl border bg-card p-4 text-card-foreground shadow-sm transition-shadow hover:shadow-md">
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
