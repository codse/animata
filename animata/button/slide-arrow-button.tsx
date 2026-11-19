import { ArrowRight } from "lucide-react";
import type React from "react";

import { cn } from "@/lib/utils";

interface SlideArrowButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  text?: string;
  primaryColor?: string;
}

export default function SlideArrowButton({
  text = "Get Started",
  primaryColor = "#6f3cff",
  className = "",
  ...props
}: SlideArrowButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "group/slide relative flex h-12 items-center rounded-full border border-border bg-card p-1 text-sm font-semibold text-card-foreground",
        className,
      )}
      {...props}
    >
      <div
        className="absolute inset-y-1 left-1 flex w-10 items-center justify-end rounded-full transition-all duration-200 ease-in-out group-hover/slide:w-[calc(100%-0.5rem)]"
        style={{ backgroundColor: primaryColor }}
      >
        <span className="mr-3 text-white transition-all duration-200 ease-in-out">
          <ArrowRight className="size-4" />
        </span>
      </div>
      <span className="relative left-4 z-10 whitespace-nowrap px-8 text-card-foreground transition-all duration-200 ease-in-out group-hover/slide:-left-3 group-hover/slide:text-white">
        {text}
      </span>
    </button>
  );
}
