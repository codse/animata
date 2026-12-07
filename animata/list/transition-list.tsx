"use client";

import { AnimatePresence, motion } from "motion/react";
import { type ReactNode, useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const Icon = ({ children, className }: { children: string; className?: string }) => (
  <div
    className={cn(
      "flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-[15px] font-semibold",
      className,
    )}
  >
    {children}
  </div>
);

interface Item {
  id: string;
  icon: ReactNode;
  name: string;
  type: string;
  amount: number;
}

const itemListDefault: Item[] = [
  {
    id: "Item-001",
    icon: <Icon className="text-red-600 dark:text-red-400">N</Icon>,
    name: "Netflix",
    type: "Entertainment",
    amount: 13.2,
  },
  {
    id: "Item-002",
    icon: <Icon className="text-blue-600 dark:text-blue-400">G</Icon>,
    name: "Google",
    type: "Advertising",
    amount: 18.9,
  },
  {
    id: "Item-003",
    icon: <Icon className="text-red-600 dark:text-red-400">Y</Icon>,
    name: "YouTube",
    type: "Entertainment",
    amount: 23.5,
  },
  {
    id: "Item-004",
    icon: <Icon className="text-green-600 dark:text-green-400">S</Icon>,
    name: "Shopify",
    type: "Advertising",
    amount: 162.0,
  },
  {
    id: "Item-005",
    icon: <Icon className="text-foreground">A</Icon>,
    name: "Apple",
    type: "Devices",
    amount: 14.87,
  },
];

const TransitionList = ({ itemList, className }: { itemList?: Item[]; className?: string }) => {
  const [list, setList] = useState<Item[]>(itemList || itemListDefault);

  useEffect(() => {
    if (!list.length) {
      return;
    }

    const timeouts = setTimeout(() => {
      setList((prev) => prev.slice(1));
    }, 2500);

    return () => {
      clearTimeout(timeouts);
    };
  }, [list]);

  return (
    <div
      className={cn(
        "h-42 w-80 overflow-hidden rounded-xl border border-border bg-card p-2 text-card-foreground shadow-sm",
        className,
      )}
    >
      <AnimatePresence>
        {list.map((item) => (
          <motion.div
            key={item.id}
            animate={{ height: "3rem", scale: 1 }}
            exit={{ height: 0, scale: 0, marginBottom: 0 }}
            transition={{ duration: 0.5 }}
            className="mb-0.5 flex h-12 items-center gap-3 overflow-hidden rounded-lg px-3 transition-colors hover:bg-muted"
          >
            {item.icon}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-medium leading-tight">{item.name}</p>
              <p className="truncate text-[13px] leading-tight text-muted-foreground">
                {item.type}
              </p>
            </div>
            <p className="shrink-0 text-[15px] font-medium tabular-nums">
              ${item.amount.toFixed(2)}
            </p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default TransitionList;
