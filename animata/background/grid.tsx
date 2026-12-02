import { cn } from "@/lib/utils";

interface GridProps {
  /**
   * Color of the grid
   */
  color?: string;

  /**
   * Size of the grid in pixels
   */
  size?: number;

  /**
   * Content of the component
   */
  children?: React.ReactNode;

  className?: string;

  style?: React.CSSProperties;
}

function Placeholder({ size = 20 }: Pick<GridProps, "size">) {
  const widthSpread = 20;
  const heightSpread = 10;
  return (
    <div
      style={{
        // +1 to account for the border
        minWidth: `min(${widthSpread * size + 1}px, 100%)`,
        minHeight: `${heightSpread * size + 1}px`,
      }}
      className="flex h-full max-h-full w-full max-w-full items-center justify-center"
    >
      <div data-placeholder className="rounded-md bg-foreground text-background px-4 py-2">
        This has grid background
      </div>
    </div>
  );
}

export default function Grid({
  color = "#cacaca",
  size = 20,
  children,
  className,
  style,
}: GridProps) {
  return (
    <div
      style={{
        ...style,
        backgroundImage: `linear-gradient(${color} 1px, transparent 1px), linear-gradient(to right, ${color} 1px, transparent 1px)`,
        backgroundSize: `${size}px ${size}px`,
      }}
      className={cn("bg-background", className)}
    >
      {children ?? <Placeholder size={size} />}
    </div>
  );
}
