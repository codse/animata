"use client";
import type React from "react";

import { cn } from "@/lib/utils";

interface SwipeButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  firstText: string;
  secondText: string;
  className?: string;
  firstClass?: string;
  secondClass?: string;
}

export default function SwipeButton({
  className = "",
  secondText = "Get access",
  firstText = "Get access",
  firstClass = "bg-orange-500 text-white",
  secondClass = "bg-primary text-primary-foreground",
  ...props
}: SwipeButtonProps) {
  const common =
    "flex h-12 items-center justify-center px-6 text-sm font-semibold duration-300 ease-in-out";
  return (
    <button
      type="button"
      {...props}
      className={cn("group/button relative min-w-fit overflow-hidden rounded-full", className)}
    >
      <span
        className={cn(
          "absolute inset-0 translate-y-full group-hover/button:translate-y-0",
          common,
          secondClass,
        )}
      >
        {secondText}
      </span>
      <span className={cn("group-hover/button:-translate-y-full", common, firstClass)}>
        {firstText}
      </span>
    </button>
  );
}
