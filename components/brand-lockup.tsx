import { Icons } from "@/components/icons";
import { brandLabelClassName } from "@/lib/brand-label";
import { cn } from "@/lib/utils";

/**
 * Mark + wordmark, sized from the type: the mark's ink is as tall as the wordmark's ascenders
 * (0.69em in Urbanist) and drops 0.06em below the baseline, so the tilted mark looks centred on
 * the lowercase. The gap is just under one stem. Set the size with
 * font-size on the parent; recolor with `markClassName` (e.g. `[&_*]:fill-(--footer-accent)`).
 */
export function BrandLockup({
  className,
  markClassName,
  label = "animata",
}: {
  className?: string;
  markClassName?: string;
  label?: string;
}) {
  return (
    <span className={cn("inline-flex items-baseline gap-[0.1em]", brandLabelClassName, className)}>
      <Icons.logoMark
        aria-hidden="true"
        className={cn(
          "relative top-[0.06em] h-[0.69em] w-auto shrink-0 self-baseline",
          markClassName,
        )}
      />
      <span>{label}</span>
    </span>
  );
}
