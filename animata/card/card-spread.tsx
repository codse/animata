import { cn } from "@/lib/utils";

import "./card-spread.css";

type SpreadCard = {
  id: string;
  label: string;
  title: string;
  lines: string[];
  /** Tint for the card's label and rule, light and dark. */
  tone: string;
};

const cards: SpreadCard[] = [
  {
    id: "notes",
    label: "Notes",
    title: "Kitchen remodel",
    lines: ["Farmhouse sink", "Subway tiles", "Open shelving"],
    tone: "text-amber-600 dark:text-amber-400",
  },
  {
    id: "shopping",
    label: "Shopping",
    title: "This week",
    lines: ["Milk", "Eggs", "Spaghetti"],
    tone: "text-sky-600 dark:text-sky-400",
  },
  {
    id: "reminders",
    label: "Reminders",
    title: "Saturday",
    lines: ["Museum tickets", "Groceries", "Call mom"],
    tone: "text-rose-600 dark:text-rose-400",
  },
  {
    id: "ideas",
    label: "Ideas",
    title: "Weekend trip",
    lines: ["Lake cabin", "Night hike", "Farmers market"],
    tone: "text-emerald-600 dark:text-emerald-400",
  },
];

function Card({ card }: { card: SpreadCard }) {
  return (
    <div className="flex h-52 w-40 flex-col rounded-3xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.05),0_1px_1px_rgb(0_0_0/0.03),0_8px_16px_-6px_rgb(0_0_0/0.12)] dark:bg-zinc-900 dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.06),0_12px_24px_-8px_rgb(0_0_0/0.6)]">
      <span className={cn("text-[11px] font-semibold uppercase tracking-wider", card.tone)}>
        {card.label}
      </span>
      <span className="mt-1 text-[15px] font-semibold leading-tight">{card.title}</span>
      <ul className="mt-auto flex flex-col gap-1.5 text-[13px] text-muted-foreground">
        {card.lines.map((line) => (
          <li key={line} className="flex items-center gap-2">
            <span className={cn("size-1.5 shrink-0 rounded-full bg-current", card.tone)} />
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CardSpread({ className }: { className?: string }) {
  return (
    <div className={cn("card-spread flex flex-col items-center gap-6 py-6", className)}>
      <label className="card-spread-open relative z-50 inline-flex cursor-pointer select-none items-center rounded-full border border-border bg-background px-3.5 py-1.5 font-medium text-[15px] text-foreground transition-colors hover:bg-accent/10 has-focus-visible:outline-2 has-focus-visible:outline-[#ffcc00] has-focus-visible:outline-offset-2">
        <input type="checkbox" className="card-spread-toggle sr-only" />
        <span className="card-spread-open__text card-spread-open__text--expand">Spread cards</span>
        <span className="card-spread-open__text card-spread-open__text--collapse">Stack cards</span>
      </label>

      <div className="card-spread-stage relative h-60 w-[30rem] max-w-full">
        {cards.map((card) => (
          <div key={card.id} className="card-spread-item absolute bottom-0 left-1/2 origin-bottom">
            <Card card={card} />
          </div>
        ))}
      </div>
    </div>
  );
}
