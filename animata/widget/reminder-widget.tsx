"use client";

import { Bell } from "lucide-react";
import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type ReminderWidgetItem = {
  id: string;
  label: string;
  done?: boolean;
};

export type ReminderWidgetProps = {
  className?: string;
  title?: string;
  items?: ReminderWidgetItem[];
};

const DEFAULT_ITEMS: ReminderWidgetItem[] = [
  { id: "passport", label: "Passport" },
  { id: "citizenship", label: "Citizenship" },
  { id: "birth-cert", label: "Birth certificate" },
  { id: "keys", label: "Keys" },
  { id: "laptop", label: "Laptop" },
  { id: "wallet", label: "Wallet" },
];

export default function ReminderWidget({
  className,
  title = "Packing",
  items = DEFAULT_ITEMS,
}: ReminderWidgetProps) {
  const itemsRef = useRef<ReminderWidgetItem[] | null>(null);
  const [rows, setRows] = useState<ReminderWidgetItem[]>([]);

  if (items !== itemsRef.current) {
    itemsRef.current = items;
    setRows(items);
  }

  const remaining = rows.filter((item) => !item.done).length;

  const toggle = (id: string) => {
    setRows((prev) => prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item)));
  };

  return (
    <div
      className={cn(
        "flex h-52 w-[432px] shrink-0 flex-col rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between gap-2">
        <p className="truncate text-[15px] font-semibold leading-none text-foreground">{title}</p>
        <div className="flex shrink-0 items-center gap-2">
          <span className="text-[13px] leading-none tabular-nums text-muted-foreground">
            {remaining} left
          </span>
          <Bell className="size-[15px] text-muted-foreground" strokeWidth={2} aria-hidden />
        </div>
      </div>

      <ul className="mt-3 grid min-h-0 flex-1 auto-rows-min grid-cols-2 gap-x-4 overflow-y-auto">
        {rows.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={item.done ?? false}
              onClick={() => toggle(item.id)}
              className="touch-manipulation flex min-h-11 w-full items-center gap-3 text-left"
            >
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  item.done
                    ? "border-sky-500 bg-sky-500"
                    : "border-muted-foreground/40 bg-transparent",
                )}
                aria-hidden
              >
                {item.done ? (
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                    <path
                      d="M8.2 2.5L4.1 7.5 1.8 5.2"
                      stroke="white"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : null}
              </span>
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-[15px] leading-snug capitalize",
                  item.done ? "text-muted-foreground line-through" : "font-medium text-foreground",
                )}
              >
                {item.label}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
