import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface IGetStartedButtonProps {
  text: string;
  className?: string;
}

export default function GetStartedButton({
  text = "Get started",
  className,
}: IGetStartedButtonProps) {
  return (
    <button
      type="button"
      className={cn(
        "group/start flex h-12 items-center justify-center gap-2 rounded-full bg-amber-100 pl-6 pr-3 text-sm font-semibold transition-colors duration-100 ease-in-out hover:bg-orange-600",
        className,
      )}
    >
      <span className="text-orange-600 transition-colors duration-100 ease-in-out group-hover/start:text-amber-100">
        {text}
      </span>
      <div
        className={cn(
          "relative flex size-6 items-center justify-center overflow-hidden rounded-full transition-transform duration-100",
          "bg-orange-600 group-hover/start:bg-amber-100",
        )}
      >
        <div className="absolute left-0 flex h-6 w-12 -translate-x-1/2 items-center justify-center transition-transform duration-200 ease-in-out group-hover/start:translate-x-0">
          <ArrowRight className="size-6 p-1 text-orange-600 opacity-0 group-hover/start:opacity-100" />
          <ArrowRight className="size-6 p-1 text-amber-100 opacity-100 transition-transform duration-300 ease-in-out group-hover/start:opacity-0" />
        </div>
      </div>
    </button>
  );
}
