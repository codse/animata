"use client";

import { motion } from "motion/react";
import { useState } from "react";

import { cn } from "@/lib/utils";

interface Team {
  name: string;
  logo: string;
}

interface ScoreProps {
  homeTeam: Team;
  awayTeam: Team;
  homeScore: number;
  awayScore: number;
  matchTime: string;
  scorer: string;
}

export default function LiveScoreWidget({
  homeTeam,
  awayTeam,
  homeScore,
  awayScore,
  matchTime,
  scorer,
}: ScoreProps) {
  const [scored, setScored] = useState(false);
  const [awayScoreDelta, setAwayScoreDelta] = useState(0);
  const [popAnimation, setPopAnimation] = useState(false);
  const awScore = awayScore + awayScoreDelta;

  return (
    <div className="flex w-[420px] max-w-full flex-col items-end gap-3">
      <motion.div
        className={cn(
          "w-full overflow-hidden rounded-4xl [corner-shape:squircle] p-1",
          scored ? "bg-sky-900 shadow-sm dark:bg-sky-950" : "bg-none",
        )}
        animate={{ height: scored ? 164 : 120 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
      >
        <div className="flex h-28 items-center justify-evenly rounded-xl [corner-shape:squircle] border border-border bg-card p-4 text-card-foreground shadow-sm">
          <div className="flex w-24 flex-col items-center gap-2">
            <img src={homeTeam.logo} alt={homeTeam.name} className="size-12 object-contain" />
            {!scored && <span className="text-[15px] font-medium">{homeTeam.name}</span>}
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <motion.div
              className="text-[34px] font-semibold leading-none tabular-nums tracking-tight"
              animate={popAnimation ? { opacity: [1, 0, 1] } : { opacity: 1 }}
              transition={{ duration: 0.5 }}
              onAnimationComplete={() => setPopAnimation(false)}
            >
              {homeScore}-{awScore}
            </motion.div>
            <div className="text-[13px] text-muted-foreground">{matchTime}</div>
          </div>

          <div className="flex w-24 flex-col items-center gap-2">
            <img src={awayTeam.logo} alt={awayTeam.name} className="size-12 object-contain" />
            {!scored && <span className="text-[15px] font-medium">{awayTeam.name}</span>}
          </div>
        </div>
        {scored && (
          <motion.div
            className="flex h-11 items-center justify-between px-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 4 }}
          >
            <div className="flex items-center gap-2 text-[15px] font-medium text-white">
              <FootbalIcon />
              <span>{scorer} scores!</span>
            </div>
            <span className="text-[13px] text-white/60">now</span>
          </motion.div>
        )}
      </motion.div>

      <button
        type="button"
        className="h-9 rounded-md bg-primary px-4 text-[15px] font-medium text-primary-foreground"
        onClick={() => {
          setScored(true);
          setPopAnimation(true);
          setTimeout(() => {
            setAwayScoreDelta((delta) => delta + 1);
          }, 500);
          setTimeout(() => {
            setScored(false);
          }, 3000);
        }}
      >
        Score
      </button>
    </div>
  );
}

function FootbalIcon() {
  return (
    <svg
      fill="currentColor"
      width="20px"
      height="20px"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M19.071 4.929a9.936 9.936 0 0 0-7.07-2.938 9.943 9.943 0 0 0-7.072 2.938c-3.899 3.898-3.899 10.243 0 14.142a9.94 9.94 0 0 0 7.073 2.938 9.936 9.936 0 0 0 7.07-2.937c3.899-3.898 3.899-10.243-.001-14.143zM12.181 4h-.359c.061-.001.119-.009.18-.009s.118.008.179.009zm6.062 13H16l-1.258 2.516a7.956 7.956 0 0 1-2.741.493 7.96 7.96 0 0 1-2.746-.494L8 17.01H5.765a7.96 7.96 0 0 1-1.623-3.532L6 11 4.784 8.567a7.936 7.936 0 0 1 1.559-2.224 7.994 7.994 0 0 1 3.22-1.969L12 6l2.438-1.625a8.01 8.01 0 0 1 3.22 1.968 7.94 7.94 0 0 1 1.558 2.221L18 11l1.858 2.478A7.952 7.952 0 0 1 18.243 17z" />
      <path d="m8.5 11 1.5 4h4l1.5-4L12 8.5z" />
    </svg>
  );
}
