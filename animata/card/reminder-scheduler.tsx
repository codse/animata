"use client";

import type React from "react";
import { useEffect, useId, useState } from "react";

import { cn } from "@/lib/utils";

interface ReminderSchedulerProps {
  isRepeating: boolean;
  toggleRepeating: () => void;
  repeatInterval: string;
  setRepeatInterval: (interval: string) => void;
  daysOfWeek: string[];
}

const ReminderScheduler: React.FC<ReminderSchedulerProps> = ({
  isRepeating,
  toggleRepeating,
  repeatInterval,
  setRepeatInterval,
  daysOfWeek,
}) => {
  const selectedDays = isRepeating ? new Set(["Th", "Fr", "Su"]) : new Set(["Mo", "We", "Sa"]);
  const repeatSelectId = useId();
  return (
    <div className="mx-auto max-w-sm rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
      {/* Toggle Switch */}
      <div className="mb-4 flex items-center justify-between">
        <span className="text-xl text-foreground">Is repeating</span>
        <Switch toggle={toggleRepeating} value={isRepeating} />
      </div>

      {/* Repeat Interval Dropdown */}
      <div
        className={cn(
          "mb-4 flex justify-between transition-opacity duration-500 ease-in-out",
          !isRepeating && "opacity-40",
        )}
      >
        <label htmlFor={repeatSelectId} className="mt-5 text-foreground">
          Repeat
        </label>
        <select
          id={repeatSelectId}
          disabled={!isRepeating}
          value={repeatInterval}
          onChange={(e) => setRepeatInterval(e.target.value)}
          className="mt-2 block w-[70%] rounded-md border border-border bg-card px-3 py-3 font-semibold text-foreground shadow-sm focus:border-border focus:outline-hidden"
        >
          <option value="Daily">Daily</option>
          <option value="Weekly">Weekly</option>
          <option value="Monthly">Monthly</option>
        </select>
      </div>

      {/* Day Selection */}
      <div className="flex items-center rounded-lg bg-muted p-4">
        <div className="grid grid-cols-7 justify-around gap-2">
          {daysOfWeek.map((day) => (
            <SwapText
              key={day}
              check={selectedDays.has(day)}
              initialText={day}
              finalText={day}
              supportsHover={false}
              initialTextClassName="w-[37px] h-[37px] item-center text-center opacity-50 text-sm text-foreground rounded-md p-2"
              finalTextClassName="w-[37px] h-[37px] item-center text-center text-sm text-foreground bg-card rounded-md p-2"
            />
          ))}
        </div>
      </div>
    </div>
  );
};

const Switch = ({ toggle, value }: { toggle: () => void; value: boolean }) => {
  const id = useId();
  return (
    <label htmlFor={id} className="inline-flex cursor-pointer items-center">
      <input
        id={id}
        checked={value}
        type="checkbox"
        className="peer sr-only"
        onChange={toggle}
        aria-label="Toggle repeating reminder"
      />
      <div className="rtl:peer-checked:after:-translate-x-[unset] peer relative h-8 w-[53px] rounded-full bg-input transition-colors duration-500 after:absolute after:start-[5px] after:top-[4px] after:h-6 after:w-6 after:rounded-full after:border after:border-transparent after:bg-background after:shadow-sm after:transition-transform after:duration-300 after:content-[''] peer-checked:bg-green-300 peer-checked:after:translate-x-[19px] dark:peer-checked:bg-green-600"></div>
    </label>
  );
};
// credit: author: harimanok_ , https://github.com/hari
interface SwapTextProps extends React.ComponentPropsWithoutRef<"div"> {
  initialText: string;
  finalText: string;
  supportsHover?: boolean;
  textClassName?: string;
  initialTextClassName?: string;
  finalTextClassName?: string;
  disableClick?: boolean;
  check?: boolean;
}

function SwapText({
  initialText,
  finalText,
  className,
  supportsHover = true,
  textClassName,
  initialTextClassName,
  finalTextClassName,
  disableClick,
  check,
  ...props
}: SwapTextProps) {
  const [active, setActive] = useState<boolean>(!check);
  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (check) {
      timeoutId = setTimeout(() => {
        setActive((current) => !current);
      }, 100);
    } else {
      timeoutId = setTimeout(() => {
        setActive((current) => !current);
      }, 100);
    }
    return () => {
      clearTimeout(timeoutId); // clear the timeout when component unmounts
    };
  }, [check]);
  const common = "block transition-transform duration-1000 ease-slow";
  const longWord = finalText.length > initialText.length ? finalText : null;
  return (
    <div {...props} className={cn("relative overflow-hidden text-foreground", className)}>
      <button
        type="button"
        disabled={disableClick}
        className={cn(
          "group/reminder w-full cursor-pointer select-none border-0 bg-transparent p-0 text-left text-3xl font-bold text-inherit",
          textClassName,
        )}
        onClick={() => !disableClick && setActive((current) => !current)}
      >
        <span
          className={cn(common, initialTextClassName, {
            "flex flex-col": true,
            "-translate-y-full": active,
            "group-hover/reminder:-translate-y-full": supportsHover,
          })}
        >
          {initialText}
          {Boolean(longWord?.length) && <span className="invisible h-0">{longWord}</span>}
        </span>
        <span
          className={cn(`${common} absolute top-full`, finalTextClassName, {
            "-translate-y-full": active,
            "group-hover/reminder:-translate-y-full": supportsHover,
          })}
        >
          {finalText}
        </span>
      </button>
    </div>
  );
}
export default ReminderScheduler;
