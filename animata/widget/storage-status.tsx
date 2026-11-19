import { HardDriveIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export type StorageStatusItem = {
  label: string;
  value: number;
  color: string;
};

export type StorageStatusProps = {
  className?: string;
  total?: number;
  items?: StorageStatusItem[];
};

const DEFAULT_ITEMS: StorageStatusItem[] = [
  { label: "System", value: 50, color: "bg-slate-500" },
  { label: "Audio", value: 80, color: "bg-purple-500" },
  { label: "Video", value: 150, color: "bg-orange-500" },
];

export default function StorageStatus({
  className,
  total = 512,
  items = DEFAULT_ITEMS,
}: StorageStatusProps) {
  const used = items.reduce((acc, item) => acc + item.value, 0);
  const free = Math.max(0, total - used);

  return (
    <div
      className={cn(
        "group/storage flex size-52 flex-col rounded-xl border border-border bg-card p-4 font-sans text-card-foreground shadow-sm",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between">
        <p className="text-[15px] font-semibold leading-none text-foreground">Storage</p>
        <HardDriveIcon className="size-[15px] text-muted-foreground" strokeWidth={2} aria-hidden />
      </div>

      <p className="mt-3 text-[22px] font-normal leading-none tabular-nums tracking-tight text-foreground">
        {used} GB
        <span className="ml-1 text-[13px] tracking-normal text-muted-foreground">
          of {total} GB
        </span>
      </p>

      <div className="mt-3 flex h-6 w-full shrink-0 gap-1">
        {items.map((item) => (
          <div
            key={item.label}
            className={cn(
              "h-full rounded-md transition-all group-hover/storage:opacity-90",
              item.color,
            )}
            style={{ width: `${(item.value / total) * 100}%` }}
          />
        ))}
        <div className="h-full min-w-1 flex-1 rounded-md bg-muted" />
      </div>

      <ul className="mt-auto flex flex-col gap-1.5 text-[13px] leading-none">
        {items.map((item) => (
          <li key={item.label} className="flex items-center gap-2">
            <span className={cn("size-2 shrink-0 rounded-full", item.color)} aria-hidden />
            <span className="flex-1 text-muted-foreground">{item.label}</span>
            <span className="font-medium tabular-nums text-foreground">{item.value} GB</span>
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span className="size-2 shrink-0 rounded-full bg-muted-foreground/30" aria-hidden />
          <span className="flex-1 text-muted-foreground">Free</span>
          <span className="font-medium tabular-nums text-foreground">{free} GB</span>
        </li>
      </ul>
    </div>
  );
}
