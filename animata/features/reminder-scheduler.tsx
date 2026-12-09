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
    <div className="flex w-[420px] max-w-full flex-col gap-4 rounded-4xl [corner-shape:squircle] bg-card p-6 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]">
      <div className="flex items-center justify-between">
        <span className="text-[15px] font-medium text-foreground">Is repeating</span>
        <Switch toggle={toggleRepeating} value={isRepeating} />
      </div>

      <div
        className={cn(
          "flex items-center justify-between transition-opacity duration-500 ease-in-out",
          !isRepeating && "opacity-40",
        )}
      >
        <label htmlFor={repeatSelectId} className="text-[15px] font-medium text-foreground">
          Repeat
        </label>
        <select
          id={repeatSelectId}
          disabled={!isRepeating}
          value={repeatInterval}
          onChange={(e) => setRepeatInterval(e.target.value)}
          className="block h-9 w-[70%] rounded-md border border-border bg-card px-3 text-[15px] font-medium text-foreground shadow-sm focus:border-border focus:outline-hidden"
        >
          <option value="Daily">Daily</option>
          <option value="Weekly">Weekly</option>
          <option value="Monthly">Monthly</option>
        </select>
      </div>

      <div className="flex items-center rounded-xl [corner-shape:squircle] bg-muted p-4">
        <div className="grid w-full grid-cols-7 justify-items-center gap-2">
          {daysOfWeek.map((day) => (
            <SwapText
              key={day}
              check={selectedDays.has(day)}
              initialText={day}
              finalText={day}
              supportsHover={false}
              initialTextClassName="w-[37px] h-[37px] items-center text-center opacity-50 text-[13px] font-medium text-foreground rounded-md p-2"
              finalTextClassName="w-[37px] h-[37px] items-center text-center text-[13px] font-medium text-foreground bg-card rounded-md p-2"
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
    let timeoutId: ReturnType<typeof setTimeout>;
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
      clearTimeout(timeoutId);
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
          "group/reminder w-full cursor-pointer select-none border-0 bg-transparent p-0 text-left text-inherit",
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
