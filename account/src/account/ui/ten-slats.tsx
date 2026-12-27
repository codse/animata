/** Ten slats, each a strip of a Pro component. A slat stands for one minute left on a sign-in link,
 * or for one token left to make: a used one drops out of the row. */
import { siteMedia } from "@/lib/site-media";
import { cn } from "@/lib/utils";

/** The strips in row order, with the part of each picture they show. */
const PICTURES = [
  ["aurora", "object-[60%_50%]"],
  ["fin-ribbon", "object-[72%_50%]"],
  ["prism-light", "object-[8%_50%]"],
  ["pill-meter", "object-[68%_50%]"],
  ["reeded-glass", "object-[50%_50%]"],
  ["oil-film", "object-[7%_50%]"],
  ["light-columns", "object-[72%_50%]"],
  ["light-tunnel", "object-[30%_50%]"],
  ["horizon-glow", "object-[50%_50%]"],
  ["warp-grid", "object-[40%_50%]"],
] as const;

export const SLAT_COUNT = PICTURES.length;

/** The edge keeps the black pictures visible on a dark page. */
const slatClass =
  "relative block overflow-hidden rounded-[4px] bg-muted dark:after:absolute dark:after:inset-0 dark:after:rounded-[4px] dark:after:inset-ring dark:after:inset-ring-white/11";

function Picture({ slot, className }: { slot: number; className?: string }) {
  const [id, focus] = PICTURES[slot % SLAT_COUNT];
  return (
    <img
      src={siteMedia(`account/slats/${id}.webp`)}
      alt=""
      width={720}
      height={576}
      decoding="async"
      className={cn("absolute inset-0 size-full object-cover", focus, className)}
    />
  );
}

/** The row. `down` holds the slots that have dropped out. With `minutes`, the page script drops
 * the rest as time passes. */
export function TenSlats({
  label,
  down = new Set(),
  minutes = false,
}: {
  label: string;
  down?: ReadonlySet<number>;
  minutes?: boolean;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      data-minute-slats={minutes ? "" : undefined}
      className="mt-1 mb-6 grid h-50 grid-cols-10 gap-[3px] sm:mb-8 sm:h-80 sm:gap-1"
    >
      {PICTURES.map(([id], slot) => (
        <span key={id} className={slatClass} data-down={down.has(slot) ? "" : undefined}>
          <Picture
            slot={slot}
            className="transition-transform duration-800 in-data-down:translate-y-[101%] motion-reduce:transition-none"
          />
        </span>
      ))}
    </div>
  );
}

/** One slat on its own, beside the token that took it. */
export function SlatThumb({ slot }: { slot: number }) {
  return (
    <span className={cn(slatClass, "h-13 w-8 shrink-0")}>
      <Picture slot={slot} />
    </span>
  );
}
