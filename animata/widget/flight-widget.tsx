"use client";

import { Armchair } from "lucide-react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

const getTime = () => {
  const now = new Date();

  const options: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  };
  return now.toLocaleString("en-GB", options);
};

export default function FlightWidget({ className }: { className?: string }) {
  const [formattedTime, setFormattedTime] = useState(() => getTime());

  useEffect(() => {
    const now = new Date();
    const secondsUntilNextMinute = 60 - now.getSeconds();
    const timeout = setTimeout(() => {
      setFormattedTime(getTime());
    }, secondsUntilNextMinute * 1000);
    return () => clearTimeout(timeout);
  }, []);

  return (
    <div
      className={cn(
        "relative size-52 overflow-hidden rounded-4xl [corner-shape:squircle] bg-linear-to-b from-blue-100 to-teal-100 p-4 pl-20 font-sans text-black shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]",
        className,
      )}
    >
      <div className="absolute inset-y-0 left-0 w-16 overflow-hidden bg-linear-to-b from-blue-100 to-blue-300">
        <div className="absolute bottom-0 left-full flex h-16 w-52 origin-bottom-left -rotate-90 items-center justify-center gap-3 bg-pink-100">
          <div className="text-[15px] font-semibold leading-none tracking-widest text-red-700">
            AIR CANADA
          </div>
          <img
            src="https://seeklogo.com/images/A/air-canada-logo-A0180CCDB8-seeklogo.com.png"
            className="size-6 mix-blend-multiply"
            alt="Air Canada logo"
          />
        </div>
      </div>
      <div className="absolute -top-2 left-14 z-10 size-4 rounded-full bg-background" />
      <div className="absolute -bottom-2 left-14 z-10 size-4 rounded-full bg-background" />

      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1 text-[22px] font-semibold leading-none">
          <p>TOR</p>
          <p>NYC</p>
        </div>
        <div className="rounded-full bg-yellow-400 px-2 py-1 font-mono text-[13px] font-semibold leading-none text-black/75">
          A50
        </div>
      </div>
      <p className="mt-4 text-[13px] font-medium leading-none text-teal-600">Flight</p>
      <div className="mt-1.5 flex items-center justify-between text-[13px] font-semibold leading-none tabular-nums">
        <p>AC951</p>
        <p className="flex items-center gap-1">
          <Armchair className="size-4" fill="currentColor" aria-hidden /> 1A
        </p>
      </div>
      <p className="mt-4 text-[13px] font-medium leading-none text-teal-600">Date & time</p>
      <p className="mt-1.5 text-[13px] font-semibold leading-none tabular-nums">{formattedTime}</p>
    </div>
  );
}
