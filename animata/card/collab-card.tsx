import { cn } from "@/lib/utils";

import "./collab-card.css";

export interface Collaborator {
  name: string;
  /** Tailwind background class for the pill. */
  pill: string;
  /** Tailwind text class for the pill label. */
  pillText?: string;
  /** Tailwind text color class for the cursor (sets `color`, used by SVG `fill`). */
  cursor: string;
}

export interface CollabCardProps {
  greeting?: string;
  eyebrow?: string;
  intro?: string;
  conjunction?: string;
  trailing?: string;
  /** Status line beside the live dot, e.g. `live · 4 editing`. */
  liveLabel?: string;
  /** Backdrop colors for the visible avatar stack (left → right). */
  presenceColors?: string[];
  /**
   * Image URLs for the avatar stack (left → right). Without them, each slot
   * shows an illustrated SVG person on its presence color.
   */
  avatars?: string[];
  /** Additional editors not shown as swatches — renders as `+N` on the stack. */
  extraCount?: number;
  collaborators?: [Collaborator, Collaborator];
  /** Optional background image URL. Falls back to a canvas gradient that follows the theme. */
  backgroundUrl?: string;
  className?: string;
}

const defaultCollaborators: [Collaborator, Collaborator] = [
  {
    name: "Dylan",
    pill: "bg-[#A259FF]",
    pillText: "text-white",
    cursor: "text-[#A259FF]",
  },
  {
    name: "Evan",
    pill: "bg-[#FF7262]",
    pillText: "text-white",
    cursor: "text-[#FF7262]",
  },
];

const defaultPresenceColors = ["#A259FF", "#FF7262", "#1ABCFE", "#0ACF83"];

const people = [
  { skin: "#f2c9a8", hair: "#2a1d16", style: "short" },
  { skin: "#9a6342", hair: "#15110f", style: "curly" },
  { skin: "#e9b892", hair: "#6b4529", style: "long" },
  { skin: "#c58b62", hair: "#1c1714", style: "bun" },
] as const;

/** Illustrated head-and-shoulders avatar, drawn on its presence color. */
function PersonAvatar({ color, index }: { color: string; index: number }) {
  const person = people[index % people.length];
  return (
    <svg viewBox="0 0 32 32" className="block size-full" aria-hidden="true">
      <rect width="32" height="32" fill={color} />
      {person.style === "long" && (
        <path d="M8.5 15c0-6 3.2-9.5 7.5-9.5s7.5 3.5 7.5 9.5v8h-15z" fill={person.hair} />
      )}
      <path d="M5 32c0-6.4 4.9-10 11-10s11 3.6 11 10z" fill="rgba(255,255,255,0.88)" />
      <rect x="13.6" y="17" width="4.8" height="6" rx="2" fill={person.skin} />
      <circle cx="16" cy="13.5" r="6" fill={person.skin} />
      {person.style === "short" && (
        <path
          d="M10 13c0-4.2 2.7-6.6 6.2-6.6 3.6 0 5.9 2.4 5.9 5.8-2.6.2-6.2-.8-8-2.6-.9 1.6-2.3 2.9-4.1 3.4z"
          fill={person.hair}
        />
      )}
      {person.style === "curly" && (
        <g fill={person.hair}>
          <circle cx="11.6" cy="10.4" r="2.6" />
          <circle cx="14.6" cy="8" r="2.8" />
          <circle cx="18" cy="7.8" r="2.8" />
          <circle cx="20.8" cy="10.2" r="2.6" />
        </g>
      )}
      {person.style === "long" && (
        <path
          d="M10 13.4c.4-4.4 2.8-6.6 6-6.6s5.6 2.2 6 6.6c-3-.4-5.6-1.8-7-3.8-1.1 2-2.8 3.4-5 3.8z"
          fill={person.hair}
        />
      )}
      {person.style === "bun" && (
        <g fill={person.hair}>
          <circle cx="16" cy="5.6" r="2.6" />
          <path d="M10 13c0-4 2.6-6.2 6-6.2s6 2.2 6 6.2c-2.2-1.6-4.4-2.4-6-2.4s-3.8.8-6 2.4z" />
        </g>
      )}
    </svg>
  );
}

function PresenceStack({
  colors,
  avatars,
  extraCount,
  className,
}: {
  colors: string[];
  avatars?: string[];
  extraCount: number;
  className?: string;
}) {
  const overlap = "-ml-[1.08cqi]";
  const count = avatars?.length ? avatars.length : colors.length;

  return (
    <ul className={cn("m-0 flex list-none items-center p-0", className)} aria-hidden="true">
      {Array.from({ length: count }, (_, index) => {
        const color = colors[index % colors.length] ?? "#A259FF";
        const src = avatars?.[index];
        return (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed stack, colors can repeat
            key={`${src ?? color}-${index}`}
            className={cn("relative size-[3.25cqi] shrink-0", index > 0 && overlap)}
            style={{ zIndex: index + 1 }}
          >
            <span
              className="block size-full overflow-hidden rounded-full ring-2 ring-white dark:ring-[#0e0e12]"
              style={{ backgroundColor: color }}
            >
              {src ? (
                // biome-ignore lint/performance/noImgElement: copy-paste component, no framework image loader
                <img src={src} alt="" className="size-full object-cover" draggable={false} />
              ) : (
                <PersonAvatar color={color} index={index} />
              )}
            </span>
          </li>
        );
      })}
      {extraCount > 0 ? (
        <li
          className={cn("relative size-[3.25cqi] shrink-0", overlap)}
          style={{ zIndex: count + 1 }}
        >
          <span
            className={cn(
              "flex size-full items-center justify-center rounded-full ring-2 ring-white dark:ring-[#0e0e12]",
              "bg-zinc-200 dark:bg-[oklch(0.26_0.012_285)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]",
              "font-(family-name:--font-mono) text-[1.65cqi] font-medium leading-none tabular-nums tracking-tight text-zinc-700 dark:text-white/88",
            )}
          >
            +{extraCount}
          </span>
        </li>
      ) : null}
    </ul>
  );
}

function Cursor({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("h-[6.5cqi] w-[6.5cqi] drop-shadow-[0_2px_4px_rgba(0,0,0,0.28)]", className)}
    >
      <path
        d="M4 3.2 L4 19.4 L8.6 15.2 L11.4 21.2 L14 20 L11.2 14 L17.2 13.6 Z"
        fill="currentColor"
        stroke="white"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClickBurst({ className }: { className?: string }) {
  return (
    <span
      data-burst=""
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inline-block h-[3cqi] w-[3cqi]",
        "before:absolute before:inset-[35%] before:rounded-full before:bg-current",
        "after:absolute after:inset-0 after:rounded-full",
        "after:bg-[conic-gradient(from_0deg,transparent_0_8%,currentColor_8%_12%,transparent_12%_33%,currentColor_33%_37%,transparent_37%_58%,currentColor_58%_62%,transparent_62%_83%,currentColor_83%_87%,transparent_87%)]",
        "after:mask-[radial-gradient(circle,transparent_38%,black_40%,black_60%,transparent_62%)]",
        className,
      )}
    />
  );
}

export default function CollabCard({
  greeting = "hello!",
  eyebrow = "Now in multiplayer",
  intro = "editing",
  conjunction = "&",
  trailing = "",
  liveLabel = "Live · 4 editing",
  presenceColors = defaultPresenceColors,
  avatars,
  extraCount = 2,
  collaborators = defaultCollaborators,
  backgroundUrl,
  className,
}: CollabCardProps) {
  const [first, second] = collaborators;

  return (
    <div
      className={cn(
        "group/collab relative isolate aspect-3/2 w-full overflow-hidden rounded-4xl [corner-shape:squircle]",
        "bg-[#f6f6f8] text-zinc-900 shadow-lg ring-1 ring-black/5",
        "dark:bg-[#111114] dark:text-white dark:ring-white/10",
        "@container",
        // A cover image keeps the light-on-dark text in both themes.
        backgroundUrl && "dark",
        className,
      )}
      style={
        backgroundUrl
          ? {
              backgroundImage: `url(${backgroundUrl})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      {!backgroundUrl && (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[linear-gradient(165deg,#ffffff_0%,#f5f5f8_55%,#ededf2_100%)] dark:bg-[linear-gradient(165deg,#18181f_0%,#0c0c10_55%,#09090c_100%)]"
        />
      )}

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_18%_88%,color-mix(in_oklch,#A259FF_20%,transparent)_0%,transparent_70%),radial-gradient(ellipse_60%_50%_at_88%_22%,color-mix(in_oklch,#FF7262_16%,transparent)_0%,transparent_68%)] dark:bg-[radial-gradient(ellipse_70%_55%_at_18%_88%,color-mix(in_oklch,#A259FF_42%,transparent)_0%,transparent_70%),radial-gradient(ellipse_60%_50%_at_88%_22%,color-mix(in_oklch,#FF7262_32%,transparent)_0%,transparent_68%)]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.22] bg-[radial-gradient(rgba(24,24,27,0.4)_1px,transparent_1.2px)] dark:opacity-[0.16] dark:bg-[radial-gradient(rgba(255,255,255,0.32)_1px,transparent_1.2px)] [background-size:14px_14px] [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_88%)]"
      />

      <header className="absolute inset-x-[5cqi] top-[4cqi] z-10 flex items-center justify-between gap-[2cqi]">
        <span className="flex min-w-0 items-center gap-[1.4cqi] text-[2.4cqi] font-medium leading-none tracking-tight text-zinc-600 dark:text-white/75">
          <span className="relative inline-flex h-[1.7cqi] w-[1.7cqi] shrink-0">
            <span className="collab-live-ping absolute inset-0 rounded-full bg-emerald-400/70" />
            <span className="relative inline-block h-full w-full rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.75)]" />
          </span>
          <span className="truncate tabular-nums leading-snug">{liveLabel}</span>
        </span>
        <PresenceStack colors={presenceColors} avatars={avatars} extraCount={extraCount} />
      </header>

      <div className="relative flex h-full w-full flex-col items-center justify-center gap-[3.2cqi] px-[5.5cqi] pb-[5cqi] pt-[9cqi]">
        <p className="max-w-[88%] text-center text-[2.75cqi] font-medium leading-snug tracking-tight text-[#0D99FF]">
          {eyebrow}
        </p>

        <div className="relative w-[80%] max-w-full">
          <div className="relative grid place-items-center rounded-[1.8cqi] border-2 border-dashed border-[#0D99FF]/75 px-[5.5cqi] py-[4.2cqi]">
            {[
              "-left-[0.9cqi] -top-[0.9cqi]",
              "-right-[0.9cqi] -top-[0.9cqi]",
              "-left-[0.9cqi] -bottom-[0.9cqi]",
              "-right-[0.9cqi] -bottom-[0.9cqi]",
            ].map((pos) => (
              <span
                key={pos}
                aria-hidden="true"
                className={cn(
                  "absolute h-[1.7cqi] w-[1.7cqi] rounded-[0.25cqi] bg-white ring-[1.5px] ring-[#0D99FF] shadow-[0_1px_2px_rgba(0,0,0,0.12)] dark:bg-[#111114] dark:shadow-[0_2px_4px_rgba(0,0,0,0.35)]",
                  pos,
                )}
              />
            ))}
            <h2 className="font-(family-name:--font-display) text-[17.5cqi] font-medium leading-[0.92] tracking-[-0.035em] text-zinc-900 dark:text-white">
              {greeting}
            </h2>
          </div>

          <span
            aria-hidden="true"
            className="collab-cursor collab-cursor--host pointer-events-none absolute left-[-2.8cqi] top-[-3.6cqi] text-zinc-900 dark:text-white"
          >
            <Cursor />
          </span>
        </div>

        <p className="flex max-w-full flex-wrap items-baseline justify-center gap-x-[1.5cqi] gap-y-[1.2cqi] text-[3.85cqi] font-medium leading-none tracking-tight text-zinc-800 dark:text-white/95">
          <span className="text-zinc-600 dark:text-white/80">{intro}</span>

          <span className="relative inline-flex items-center">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-[2.8cqi] py-[0.55cqi] text-[3.5cqi] font-semibold leading-none",
                first.pill,
                first.pillText ?? "text-white",
              )}
            >
              {first.name}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "collab-cursor collab-cursor--first pointer-events-none absolute bottom-[-2.9cqi] right-[-1.8cqi]",
                first.cursor,
              )}
            >
              <Cursor className="-scale-x-100" />
              <ClickBurst className="right-[-0.7cqi] top-[-0.7cqi]" />
            </span>
          </span>

          <span className="text-zinc-400 dark:text-white/55">{conjunction}</span>

          <span className="relative inline-flex items-center">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-[2.8cqi] py-[0.55cqi] text-[3.5cqi] font-semibold leading-none",
                second.pill,
                second.pillText ?? "text-white",
              )}
            >
              {second.name}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "collab-cursor collab-cursor--second pointer-events-none absolute right-[-2.8cqi] top-[-3.2cqi]",
                second.cursor,
              )}
            >
              <Cursor />
              <ClickBurst className="bottom-[-0.7cqi] left-[-0.7cqi]" />
            </span>
          </span>

          {trailing ? <span className="text-zinc-600 dark:text-white/80">{trailing}</span> : null}
        </p>
      </div>
    </div>
  );
}
