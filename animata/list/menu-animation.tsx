import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface MenuAnimationProps {
  menuItems: string[];
  className?: string;
}

export default function MenuAnimation({ menuItems, className }: MenuAnimationProps) {
  return (
    <div className={cn("flex min-w-fit flex-col gap-2 overflow-hidden px-10", className)}>
      {menuItems.map((item) => (
        // The row alone takes the pointer. Its children move on hover, and if they took the
        // pointer too, a pointer at the text's edge would unhover the row as the text slid away.
        <div
          key={item}
          className="group/menu flex cursor-pointer items-center gap-3 *:pointer-events-none"
        >
          <ArrowRight className="size-9 shrink-0 -translate-x-full text-foreground opacity-0 transition-all duration-300 ease-out group-hover/menu:translate-x-0 group-hover/menu:text-blue-500 group-hover/menu:opacity-100 dark:group-hover/menu:text-blue-400" />

          <span className="z-10 -translate-x-12 whitespace-nowrap text-4xl font-semibold tracking-tight text-foreground transition-transform duration-300 ease-out group-hover/menu:translate-x-0 group-hover/menu:text-blue-500 dark:group-hover/menu:text-blue-400">
            {item}
          </span>
        </div>
      ))}
    </div>
  );
}
