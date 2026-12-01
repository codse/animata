import { cn } from "@/lib/utils";

export type CalendarEventVariant = "violet" | "cyan" | "emerald" | "amber" | "rose";

export type CalendarEventItem = {
  title: string;
  time: string;
  variant?: CalendarEventVariant;
};

export type CalendarEventProps = {
  className?: string;
  /** Defaults to today. */
  date?: Date;
  events?: CalendarEventItem[];
  maxVisible?: number;
};

export const DEFAULT_CALENDAR_EVENTS: CalendarEventItem[] = [
  { title: "Design critique", time: "10:00 – 10:45", variant: "violet" },
  { title: "Lunch with Alex", time: "12:30 – 1:15", variant: "cyan" },
  { title: "Ship review", time: "3:00 – 4:00", variant: "emerald" },
];

const VARIANT_STYLES: Record<
  CalendarEventVariant,
  { chip: string; dot: string; title: string; time: string }
> = {
  violet: {
    chip: "bg-violet-500/15 dark:bg-violet-500/25",
    dot: "bg-violet-600",
    title: "text-foreground",
    time: "text-muted-foreground",
  },
  cyan: {
    chip: "bg-cyan-500/15 dark:bg-cyan-500/25",
    dot: "bg-cyan-600",
    title: "text-foreground",
    time: "text-muted-foreground",
  },
  emerald: {
    chip: "bg-emerald-500/15 dark:bg-emerald-500/25",
    dot: "bg-emerald-600",
    title: "text-foreground",
    time: "text-muted-foreground",
  },
  amber: {
    chip: "bg-amber-500/15 dark:bg-amber-500/25",
    dot: "bg-amber-600",
    title: "text-foreground",
    time: "text-muted-foreground",
  },
  rose: {
    chip: "bg-rose-500/15 dark:bg-rose-500/25",
    dot: "bg-rose-600",
    title: "text-foreground",
    time: "text-muted-foreground",
  },
};

function eventTimeStart(time: string) {
  const parts = time.split(/\s[–-]\s/);
  return parts[0]?.trim() ?? time;
}

function EventRow({ event, index }: { event: CalendarEventItem; index: number }) {
  const variant = VARIANT_STYLES[event.variant ?? "violet"];
  return (
    <li
      className={cn(
        "flex shrink-0 gap-2 rounded-2xl [corner-shape:squircle] px-2 py-1 animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:animate-none",
        variant.chip,
      )}
      style={{ animationDelay: `${120 + index * 90}ms` }}
    >
      <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", variant.dot)} aria-hidden />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className={cn("truncate text-[15px] font-semibold leading-snug", variant.title)}>
          {event.title}
        </p>
        <p className={cn("truncate text-[13px] leading-snug tabular-nums", variant.time)}>
          {event.time}
        </p>
      </div>
    </li>
  );
}

export default function CalendarEvent({
  className,
  date = new Date(),
  events = DEFAULT_CALENDAR_EVENTS,
  maxVisible = 2,
}: CalendarEventProps) {
  const list = events;
  const visible = list.slice(0, maxVisible);
  const extra = list.length - maxVisible;
  const nextEvent = list[maxVisible];

  return (
    <div
      className={cn(
        "flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        className,
      )}
    >
      <div className="flex shrink-0 items-baseline gap-1.5">
        <p className="text-[15px] font-semibold leading-none text-rose-500">
          {date.toLocaleString("default", { weekday: "short" })}
        </p>
        <p className="text-[22px] font-normal leading-none tabular-nums tracking-tight text-foreground">
          {date.getDate()}
        </p>
      </div>

      {visible.length > 0 ? (
        <ul className="mt-3 flex shrink-0 flex-col gap-1">
          {visible.map((event, index) => (
            <EventRow key={`${event.title}-${index}`} event={event} index={index} />
          ))}
        </ul>
      ) : (
        <p className="mt-3 shrink-0 text-[13px] leading-snug text-muted-foreground">
          No events today
        </p>
      )}

      {extra > 0 ? (
        <div
          className="mt-auto flex h-8 shrink-0 items-center justify-between gap-2 rounded-2xl [corner-shape:squircle] bg-muted/60 px-2 animate-in fade-in fill-mode-both duration-500 motion-reduce:animate-none"
          style={{ animationDelay: `${120 + visible.length * 90}ms` }}
        >
          <p className="shrink-0 text-[13px] font-medium leading-snug text-foreground">
            +{extra} more
          </p>
          <p className="min-w-0 truncate text-right text-[13px] leading-snug tabular-nums text-muted-foreground">
            {nextEvent ? eventTimeStart(nextEvent.time) : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
