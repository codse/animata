"use client";

import { BikeIcon } from "lucide-react";

import Progress from "@/animata/graphs/progress";
import SwapText from "@/animata/text/swap-text";
import { cn } from "@/lib/utils";

function CardStack() {
  const backgroundCards = [
    "bg-blue-500/20",
    "bg-yellow-500/30",
    "bg-green-500/40",
    "bg-red-500/50",
  ];

  const goal = 15;
  const progress = 30;

  return (
    <div className="relative mt-3 w-full flex-1 place-content-end self-center">
      {backgroundCards.map((card, index) => (
        <div
          key={card}
          className={cn("mx-auto mb-[1px] h-[6px] rounded-sm", card)}
          style={{
            width: `calc(100% - ${(backgroundCards.length - index) * 16}px)`,
          }}
        />
      ))}
      <div className="rounded-2xl [corner-shape:squircle] bg-pink-500 px-3 py-2">
        <div className="mb-2 flex items-center justify-between text-[15px] font-semibold leading-none">
          <span>Goal</span>
          <SwapText
            initialText={`${goal}km`}
            finalText={`${(goal * progress) / 100}km`}
            textClassName="text-[15px] font-semibold leading-none tabular-nums text-gray-300"
          />
        </div>
        <Progress
          progress={progress}
          filledClassName="bg-blue-100 dark:bg-blue-100"
          emptyClassName="bg-zinc-900/30"
        />
      </div>
    </div>
  );
}

export default function Cycling({
  className,
  title = "Cycling",
}: {
  className?: string;
  title?: string;
}) {
  return (
    <div
      className={cn(
        "group/cycling flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-zinc-900 p-4 font-sans shadow-[0_0_0_1px_rgb(255_255_255/0.06),inset_0_1px_0_rgb(255_255_255/0.06),0_16px_32px_-12px_rgb(0_0_0/0.35)]",
        className,
      )}
    >
      <div className="flex shrink-0 items-center justify-between">
        <p className="text-[15px] font-semibold leading-none text-gray-400">{title}</p>
        <BikeIcon className="size-[15px] text-yellow-400" strokeWidth={2} aria-hidden />
      </div>
      <p className="mt-3 text-[22px] font-normal leading-none tabular-nums tracking-tight text-gray-300">
        2h 30m
      </p>

      <CardStack />

      <div className="mt-3 flex items-center gap-2 text-[13px] leading-none text-white">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 47.5 47.5"
          id="heart"
          width={16}
          height={16}
          className="group-hover/cycling:animate-pulse group-active/cycling:animate-pulse"
        >
          <defs>
            <clipPath id="a">
              <path d="M0 38h38V0H0v38Z"></path>
            </clipPath>
          </defs>
          <g clipPath="url(#a)" transform="matrix(1.25 0 0 -1.25 0 47.5)">
            <path
              fill="#be1931"
              d="M36.885 25.166c0 5.45-4.418 9.868-9.867 9.868-3.308 0-6.227-1.633-8.018-4.129-1.79 2.496-4.71 4.129-8.017 4.129-5.45 0-9.868-4.418-9.868-9.868 0-.772.098-1.52.266-2.241C2.752 14.413 12.216 5.431 19 2.965c6.783 2.466 16.249 11.448 17.617 19.96.17.721.268 1.469.268 2.241"
            />
          </g>
        </svg>
        <p className="mr-2">
          <span className="font-semibold tabular-nums">188</span> BPM
        </p>
        <p>
          <span className="font-semibold tabular-nums">130</span> AVG
        </p>
      </div>
    </div>
  );
}
