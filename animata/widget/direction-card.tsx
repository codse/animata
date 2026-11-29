"use client";
import { ArrowUp, CornerUpLeft, CornerUpRight } from "lucide-react";
import { type ElementType, useEffect, useState } from "react";

import { cn } from "@/lib/utils";

interface Direction {
  distance: number;
  direction: string;
  to: string;
  iconType: ElementType;
}

interface IDirectionCardProps {
  directionValues: Direction[];
  duration?: number;
  className?: string;
}

export const testDirectionProps: IDirectionCardProps = {
  directionValues: [
    {
      distance: 350,
      direction: "right",
      to: "Gurkha St.",
      iconType: CornerUpRight,
    },
    {
      distance: 700,
      direction: "left",
      to: "Rounding St.",
      iconType: CornerUpLeft,
    },
    {
      distance: 100,
      direction: "left",
      to: "Fulbari marga",
      iconType: CornerUpLeft,
    },
    {
      distance: 1000,
      direction: "straight",
      to: "hwy 16",
      iconType: ArrowUp,
    },
  ],
};

function DirectionCard({
  directionValues = testDirectionProps.directionValues,
  duration = 5000,
  className,
}: IDirectionCardProps) {
  const [directionState, setDirectionState] = useState({ currentIndex: 0, progress: 0 });
  const { currentIndex, progress } = directionState;
  const directionCount = directionValues.length;

  const prevIconType =
    directionValues[(currentIndex - 1 + directionCount) % directionCount].iconType;
  const currentIconType = directionValues[currentIndex].iconType;
  const nextIconType = directionValues[(currentIndex + 1) % directionCount].iconType;

  useEffect(() => {
    const changeDirectionInterval = setInterval(() => {
      setDirectionState((state) => ({
        currentIndex: (state.currentIndex + 1) % directionCount,
        progress: 0,
      }));
    }, duration ?? 5000);

    const progressIncrement = 100 / ((duration ?? 5000) / 100);
    const progressInterval = setInterval(() => {
      setDirectionState((state) => ({
        ...state,
        progress: state.progress >= 100 ? 100 : state.progress + progressIncrement,
      }));
    }, 100);

    return () => {
      clearInterval(changeDirectionInterval);
      clearInterval(progressInterval);
    };
  }, [duration, directionCount]);

  const currentDirection = directionValues[currentIndex];

  const renderIcon = (IconComponent: ElementType, size = 52, color = "text-gray-300") => (
    <IconComponent size={size} className={cn("text-white", color)} />
  );
  return (
    <div
      className={cn(
        "flex size-52 items-stretch justify-between gap-3 rounded-4xl [corner-shape:squircle] bg-black p-4 font-sans shadow-[0_0_0_1px_rgb(255_255_255/0.06),inset_0_1px_0_rgb(255_255_255/0.06),0_16px_32px_-12px_rgb(0_0_0/0.35)]",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col items-center justify-center gap-3">
        <p className="text-[34px] font-semibold leading-none tabular-nums tracking-tight text-white">
          {currentDirection.distance}
          <span className="text-[15px] font-medium text-white/50">m</span>
        </p>
        <div className="animate-pulse">{renderIcon(currentIconType, 52, "text-white")}</div>
        <p className="line-clamp-2 w-full text-center text-[13px] leading-snug text-gray-400">
          {currentDirection.to}
        </p>
      </div>
      <div className="flex h-full shrink-0 flex-row-reverse justify-between gap-2">
        <div className="relative flex flex-col justify-evenly">
          <div
            style={{ boxShadow: "inset 0px -30px 20px 0px black" }}
            className="absolute inset-0"
          />
          {renderIcon(prevIconType, 32)}
          {renderIcon(currentIconType, 32, "text-green-300")}
          {renderIcon(nextIconType, 32)}
        </div>
        <div className="flex h-full w-1.5 items-end rounded-full bg-gray-400">
          <div
            style={{ height: `${progress}%` }}
            className="w-1.5 rounded-full bg-green-300 shadow-glow2"
          />
        </div>
      </div>
    </div>
  );
}

export default DirectionCard;
