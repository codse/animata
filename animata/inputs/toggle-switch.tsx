"use client";
import { useId, useState } from "react";

import { cn } from "@/lib/utils";

interface IToggleSwitchProps {
  onChange?: (value: boolean) => void;
  defaultChecked?: boolean;
}

const ToggleSwitch = ({ onChange, defaultChecked }: IToggleSwitchProps) => {
  const id = useId();
  const [isChecked, setIsChecked] = useState<boolean>(defaultChecked ?? false);
  const handleCheckboxChange = () => {
    const newCheckedState = !isChecked;
    setIsChecked(newCheckedState);
    onChange?.(newCheckedState);
  };

  return (
    <label htmlFor={id} className="flex cursor-pointer select-none items-center">
      <div className="relative">
        <input
          id={id}
          type="checkbox"
          checked={isChecked}
          onChange={handleCheckboxChange}
          aria-label="Toggle switch"
          className="sr-only"
        />
        <div
          className={cn(
            "block h-8 w-14 rounded-full transition-colors",
            isChecked ? "bg-primary" : "bg-foreground/15",
          )}
        />
        <div
          className={cn(
            "absolute left-1 top-1 size-6 rounded-full bg-background shadow-sm transition-transform",
            isChecked && "translate-x-6",
          )}
        />
      </div>
    </label>
  );
};

export default ToggleSwitch;
