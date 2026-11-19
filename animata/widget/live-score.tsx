"use client";

import { Circle, Triangle } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

interface Team {
  score: number;
  win: number;
  name: string;
  icon: string;
}

interface GameInfo {
  teamOne: Team;
  teamTwo: Team;
  lap: number;
}

const maxScore = 10;
const lapCount = 5;

const getScore = (lastScore?: GameInfo): GameInfo => {
  const teamOneScore = (lastScore?.teamOne.score ?? 0) + Math.floor(Math.random() * 3) + 1;
  const teamTwoScore = (lastScore?.teamTwo.score ?? 0) + Math.floor(Math.random() * 3) + 1;

  return {
    lap: (lastScore?.lap ?? 1) + 1,
    ...lastScore,
    teamOne: {
      icon: "🇳🇵",
      name: "NPL",
      score: teamOneScore % maxScore,
      win:
        teamOneScore >= maxScore
          ? (lastScore?.teamOne.win ?? 0) + 1
          : (lastScore?.teamOne.win ?? 0),
    },
    teamTwo: {
      name: "USA",
      icon: "🇺🇸",
      score: teamTwoScore % maxScore,
      win:
        teamTwoScore >= maxScore
          ? (lastScore?.teamTwo.win ?? 0) + 1
          : (lastScore?.teamTwo.win ?? 0),
    },
  };
};

const Header = ({ game }: { game: GameInfo }) => (
  <div className="flex shrink-0 items-center justify-between text-[15px] font-semibold leading-none">
    <div className="flex items-center gap-1.5">
      <span aria-hidden>{game.teamOne.icon}</span>
      <p>{game.teamOne.name}</p>
    </div>
    <div className="flex items-center gap-1.5">
      <p>{game.teamTwo.name}</p>
      <span aria-hidden>{game.teamTwo.icon}</span>
    </div>
  </div>
);

const Score = ({ score }: { score: string }) => (
  <div className="relative flex h-20 w-10 items-center justify-center rounded-2xl [corner-shape:squircle] border-4 border-black bg-neutral-800">
    <p className="text-[48px] font-semibold leading-none tabular-nums">{score}</p>
    <div className="absolute w-full border border-black"></div>
  </div>
);

const Diamond = ({ style }: { style: string }) => (
  <div className={cn("absolute h-1.5 w-1.5 rotate-45 transform bg-gray-500", style)} />
);

export default function LiveScore({ className }: { className?: string }) {
  const [game, updateGame] = useState<GameInfo>({
    teamOne: {
      score: Math.floor(Math.random() * maxScore),
      win: Math.floor(Math.random() * 3),
      name: "NPL",
      icon: "🇳🇵",
    },
    teamTwo: {
      score: Math.floor(Math.random() * maxScore),
      win: Math.floor(Math.random() * 3),
      name: "USA",
      icon: "🇺🇸",
    },
    lap: Math.floor(Math.random() * 3) + 1,
  });

  useEffect(() => {
    let timer: NodeJS.Timeout;

    const updateScore = () => {
      const now = new Date();
      const secondsUntilNextMinute = 60 - now.getSeconds();
      timer = setTimeout(updateScore, secondsUntilNextMinute * 1000);
      updateGame((current) => {
        const next = getScore(current);
        if (next.lap === lapCount) {
          clearTimeout(timer);
        }
        return next;
      });
    };

    const timeoutId = setTimeout(updateScore, 0);

    return () => clearTimeout(timeoutId);
  }, []);

  return (
    <div
      className={cn(
        "group/score relative size-52 overflow-hidden rounded-4xl [corner-shape:squircle] bg-zinc-800 p-4 font-sans text-white shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]",
        className,
      )}
    >
      <div className="flex h-32 flex-col">
        <Header game={game} />
        <div className="flex w-full flex-1 items-center justify-center gap-2">
          <div className="flex">
            <Score score={String(game.teamOne.score).padStart(2, "0").charAt(0)} />
            <Score score={String(game.teamOne.score).padStart(2, "0").charAt(1)} />
          </div>
          <div className="flex">
            <Score score={String(game.teamTwo.score).padStart(2, "0").charAt(0)} />
            <Score score={String(game.teamTwo.score).padStart(2, "0").charAt(1)} />
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 h-14 overflow-hidden bg-zinc-950 text-[13px] font-medium leading-none text-white">
        <div className="flex h-14 items-center justify-around overflow-hidden px-4 transition-transform group-hover/score:-translate-y-full">
          <div className="flex items-center gap-1 tabular-nums">
            <Triangle fill="white" size={6} />
            <p>
              {game.lap}
              {["st", "nd", "rd"][game.lap - 1] ?? "th"}
            </p>
          </div>
          <div className="flex flex-col items-center justify-center">
            <div className="relative h-3 w-3">
              <Diamond style="bg-yellow-500 -top-1/4 left-1/4 " />
              <Diamond style="-left-1/4 top-1/4 " />
              <Diamond style="-right-1/4 top-1/4 " />
            </div>
            <div className="flex pt-1">
              <Circle size={8} fill="white" />
              <Circle size={8} color="grey" />
              <Circle size={8} color="grey" />
            </div>
          </div>
          <div className="tabular-nums">
            {game.teamOne.win} - {game.teamTwo.win}
          </div>
        </div>
        <div className="flex h-14 items-center justify-center bg-green-500 transition-transform group-hover/score:-translate-y-full">
          Some other information.
        </div>
      </div>
    </div>
  );
}
