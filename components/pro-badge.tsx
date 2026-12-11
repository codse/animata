import { cn } from "@/lib/utils";
import "./pro-badge.css";

/** Marks an Animata Pro component. `size` sets the font size the badge scales from. */
export function ProBadge({
  className,
  size,
  quiet = false,
}: {
  className?: string;
  size?: string;
  /** A lighter plate for lists, where many badges sit in one column. */
  quiet?: boolean;
}) {
  return (
    <span
      className={cn("pro-badge", quiet && "pro-badge-quiet", className)}
      style={size ? { fontSize: size } : undefined}
      title="Animata Pro"
    >
      <span className="sr-only">, Animata </span>PRO
    </span>
  );
}
