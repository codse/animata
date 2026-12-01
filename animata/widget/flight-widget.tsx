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
    // The shadow sits on a wrapper: the ticket's notches are cut out with a mask, which would
    // clip a shadow on the ticket itself. Cut-outs show whatever is behind, on any background.
    <div className="w-fit drop-shadow-[0_1px_1px_rgb(0_0_0/0.06)] drop-shadow-[0_8px_14px_rgb(0_0_0/0.1)] dark:drop-shadow-[0_12px_20px_rgb(0_0_0/0.5)]">
      <div
        className={cn(
          "relative size-52 overflow-hidden rounded-4xl [corner-shape:squircle] bg-linear-to-b from-blue-100 to-teal-100 p-4 pl-20 font-sans text-black",
          className,
        )}
        style={{
          maskImage:
            "radial-gradient(circle 8px at 4rem 0, transparent 97%, black), radial-gradient(circle 8px at 4rem 100%, transparent 97%, black)",
          maskComposite: "intersect",
        }}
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
        <p className="mt-1.5 text-[13px] font-semibold leading-none tabular-nums">
          {formattedTime}
        </p>
      </div>
    </div>
  );
}
