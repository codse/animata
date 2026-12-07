"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";

interface webHooksCardCommentProps {
  leftBoxElem: string;
  rightBoxElem: string;
}

export const WebHooks = ({ leftBoxElem, rightBoxElem }: webHooksCardCommentProps) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div className="relative h-24 w-[420px]">
      <div
        className={cn(
          "relative z-10 flex h-24 w-40 items-center justify-center rounded-2xl [corner-shape:squircle] border-2 bg-card p-4 text-center text-lg font-semibold leading-tight text-card-foreground shadow-sm transition-colors duration-500",
          isHovered ? "border-lime-500" : "border-border",
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <span>{leftBoxElem}</span>
      </div>

      <div
        className={cn(
          "absolute left-40 top-1/2 w-[100px] -translate-y-1/2 transform border-t-4 transition-colors duration-500",
          isHovered
            ? "border-solid border-lime-500 bg-lime-500"
            : "border-dotted border-border hover:border-solid",
        )}
      />

      <div
        className={cn(
          "absolute left-[148px] top-1/2 h-6 w-6 -translate-y-1/2 transform rounded-full bg-border transition-transform duration-500",
          isHovered && "translate-x-[100px] bg-lime-500",
        )}
      />

      <div
        className={cn(
          "absolute left-[260px] top-0 z-10 flex h-24 w-40 items-center justify-center rounded-2xl [corner-shape:squircle] border-2 bg-card p-4 text-center text-lg font-semibold leading-tight text-card-foreground shadow-sm transition-colors duration-500",
          isHovered ? "border-lime-500" : "border-border",
        )}
      >
        <span>{rightBoxElem}</span>
      </div>
    </div>
  );
};
