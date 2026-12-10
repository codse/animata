import { cn } from "@/lib/utils";
import "./pro-badge.css";

/** Marks an Animata Pro component. `size` sets the font size the badge scales from. */
export function ProBadge({ className, size }: { className?: string; size?: string }) {
  return (
    <span
      className={cn("pro-badge", className)}
      style={size ? { fontSize: size } : undefined}
      title="Animata Pro"
    >
      <span className="sr-only">, Animata </span>PRO
    </span>
  );
}
