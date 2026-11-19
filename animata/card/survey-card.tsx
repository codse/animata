import { useMemo, useState } from "react";

import { cn } from "@/lib/utils";

interface SurveyCardProps {
  /**
   * The items to display in the Survey.
   * Each item should have a vote and itemName.
   */
  items: {
    vote: number;
    itemName?: string;
  }[];
  /**
   * The width of the Survey in pixels. Defaults to 288.
   */
  width?: number;
  /**
   * The title of the Survey.
   */
  surveyTitle?: string;
  className?: string;
}

export default function SurveyCard({ items, width, surveyTitle, className }: SurveyCardProps) {
  const totalVotes = useMemo(() => items.reduce((acc, item) => acc + item.vote, 0), [items]);
  const maxVote = useMemo(() => Math.max(...items.map((item) => item.vote)), [items]);

  const [isParentHovered, setIsParentHovered] = useState(false);

  const handleParentMouseOver = () => {
    setIsParentHovered(true);
  };

  const handleParentMouseOut = () => {
    setIsParentHovered(false);
  };

  return (
    <div
      className={cn(
        "relative flex w-72 flex-col items-start gap-4 overflow-hidden rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm",
        className,
      )}
      style={width === undefined ? undefined : { width }}
      onMouseOver={handleParentMouseOver}
      onMouseOut={handleParentMouseOut}
      onFocus={handleParentMouseOver}
      onBlur={handleParentMouseOut}
    >
      <h3 className="text-lg font-semibold leading-tight">{surveyTitle}</h3>
      {items.map((item, index) => {
        const clampedProgress = Math.max(0, item.vote);
        const barWidth = isParentHovered ? (clampedProgress / totalVotes) * 100 * (8 / 12) : 30;
        return (
          <div key={`survey-item-${index}`} className="flex w-full items-center justify-between">
            <div
              className={cn("duration-600 flex h-6 justify-start rounded-full transition-all", {
                "animate-pulse bg-muted": !isParentHovered,
                "bg-green-600": isParentHovered && maxVote === item.vote,
                "bg-muted-foreground/40": isParentHovered && maxVote !== item.vote,
              })}
              style={{ width: `${barWidth}%` }}
            />
            <span className="shrink-0 whitespace-nowrap text-[15px] text-foreground">
              {item.itemName}
            </span>
          </div>
        );
      })}
    </div>
  );
}
