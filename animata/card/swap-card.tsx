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
    <div className="h-[50%] w-96 rounded-xl bg-muted p-4 text-foreground">
      <div className="flex h-full w-full gap-4 overflow-hidden">
        <button
          onClick={handleSwap}
          type="button"
          className="m-auto h-12 w-14 rounded-md border-2 border-border p-3"
        >
          {isFirstBoxVisible ? <LaptopMinimal /> : <LocateOff />}
        </button>
        <div className="relative h-80 w-80 overflow-hidden bg-none transition-transform duration-700 ease-in-out">
          <div
            className={cn(
              "absolute flex h-full w-full items-center justify-center transition-transform duration-700 ease-in-out",
              isFirstBoxVisible ? "translate-y-0 transform" : "-translate-y-full transform",
              firstImageClass,
            )}
          >
            <FlipCard className="h-72">
              <FlipCard.Front>
                <img
                  src={firstImage}
                  alt={firstTitle}
                  className="h-full w-full rounded-xl object-cover shadow-lg"
                />
                <div className="absolute bottom-4 left-4 text-xl font-semibold text-white">
                  {firstTitle}
                </div>
              </FlipCard.Front>
              <FlipCard.Back className="rounded-xl border border-border bg-card p-4 text-card-foreground">
                <p className="mt-1 border-t border-t-border py-4 text-base font-medium leading-normal">
                  {firstDescription}
                </p>
              </FlipCard.Back>
            </FlipCard>
          </div>
          <div
            className={cn(
              "bg-unset absolute flex h-full w-full items-center justify-center transition-transform duration-700 ease-in-out",
              isFirstBoxVisible ? "translate-y-full transform" : "translate-y-0 transform",
              secondImageClass,
            )}
          >
            <FlipCard className="h-72">
              <FlipCard.Front>
                <img
                  src={secondImage}
                  alt={secondTitle}
                  className="h-full w-full rounded-xl object-cover shadow-lg"
                />
                <div className="absolute bottom-4 left-4 text-xl font-semibold text-white">
                  {secondTitle}
                </div>
              </FlipCard.Front>
              <FlipCard.Back className="rounded-xl border border-border bg-card p-4 text-card-foreground">
                <p className="mt-1 border-t border-t-border py-4 text-base font-medium leading-normal">
                  {secondDescription}
                </p>
              </FlipCard.Back>
            </FlipCard>
          </div>
        </div>
      </div>
      <div className="mt-4 font-semibold text-foreground">
        <WaveReveal
          mode="word"
          duration="300ms"
          text={story}
          className="md:text-md text-md font-medium"
        />
      </div>
    </div>
  );
}
