"use client";
import { LaptopMinimal, LocateOff } from "lucide-react";
import { useState } from "react";

import FlipCard from "@/animata/card/flip-card";
import WaveReveal from "@/animata/text/wave-reveal";
import { cn } from "@/lib/utils";

interface SwapCardProps {
  firstImage?: string;
  secondImage?: string;
  firstImageClass?: string;
  secondImageClass?: string;
  firstTitle?: string;
  secondTitle?: string;
  firstDescription?: string;
  secondDescription?: string;
  story?: string;
}

export default function SwapCard({
  firstImage = "",
  secondImage = "",
  firstImageClass,
  secondImageClass,
  firstDescription = "first description",
  secondDescription = "second description",
  firstTitle = "first title",
  secondTitle = "second title",
  story = "Story",
}: SwapCardProps) {
  const [isFirstBoxVisible, setIsFirstBoxVisible] = useState(true);

  const handleSwap = () => {
    setIsFirstBoxVisible(!isFirstBoxVisible);
  };

  return (
    <div className="w-[420px] max-w-full rounded-4xl [corner-shape:squircle] bg-muted p-6 text-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]">
      <div className="flex w-full gap-4 overflow-hidden">
        <button
          onClick={handleSwap}
          type="button"
          className="m-auto flex size-12 shrink-0 items-center justify-center rounded-md border border-border bg-card"
        >
          {isFirstBoxVisible ? (
            <LaptopMinimal className="size-5" />
          ) : (
            <LocateOff className="size-5" />
          )}
        </button>
        <div className="relative h-80 flex-1 overflow-hidden transition-transform duration-700 ease-in-out">
          <div
            className={cn(
              "absolute flex h-full w-full items-center justify-center transition-transform duration-700 ease-in-out",
              isFirstBoxVisible ? "translate-y-0 transform" : "-translate-y-full transform",
              firstImageClass,
            )}
          >
            <FlipCard className="w-60">
              <FlipCard.Front>
                <img
                  src={firstImage}
                  alt={firstTitle}
                  className="h-full w-full rounded-2xl [corner-shape:squircle] object-cover"
                />
                <div className="absolute inset-x-6 bottom-6 text-lg font-semibold leading-tight text-white">
                  {firstTitle}
                </div>
              </FlipCard.Front>
              <FlipCard.Back className="rounded-2xl [corner-shape:squircle] border border-border bg-card p-6 text-card-foreground">
                <p className="text-[15px] text-muted-foreground">{firstDescription}</p>
              </FlipCard.Back>
            </FlipCard>
          </div>
          <div
            className={cn(
              "absolute flex h-full w-full items-center justify-center transition-transform duration-700 ease-in-out",
              isFirstBoxVisible ? "translate-y-full transform" : "translate-y-0 transform",
              secondImageClass,
            )}
          >
            <FlipCard className="w-60">
              <FlipCard.Front>
                <img
                  src={secondImage}
                  alt={secondTitle}
                  className="h-full w-full rounded-2xl [corner-shape:squircle] object-cover"
                />
                <div className="absolute inset-x-6 bottom-6 text-lg font-semibold leading-tight text-white">
                  {secondTitle}
                </div>
              </FlipCard.Front>
              <FlipCard.Back className="rounded-2xl [corner-shape:squircle] border border-border bg-card p-6 text-card-foreground">
                <p className="text-[15px] text-muted-foreground">{secondDescription}</p>
              </FlipCard.Back>
            </FlipCard>
          </div>
        </div>
      </div>
      <div className="mt-6">
        <WaveReveal
          mode="word"
          duration="300ms"
          text={story}
          className="justify-start px-0 text-[15px] font-normal text-muted-foreground md:px-0 md:text-[15px]"
        />
      </div>
    </div>
  );
}
