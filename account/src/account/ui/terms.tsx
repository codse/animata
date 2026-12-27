/** The terms of a purchase, each with a small drawing made of slats, like the row above it. Green
 * slats are what the buyer has. */
import { legalConfig, proOffer } from "@/config/legal";
import { cn } from "@/lib/utils";

type Slat = {
  x: number;
  y?: number;
  width: number;
  height?: number;
  kind?: "yours" | "coming" | "other";
};

const row = (count: number, width: number, gap: number, from = 0): Slat[] =>
  Array.from({ length: count }, (_, i) => ({ x: from + i * (width + gap), width }));

/** Drawn on 80 by 44. A term without a drawing here fails the type check. */
const drawings: Record<(typeof terms)[number]["id"], Slat[]> = {
  // Every slat.
  source: row(10, 6.2, 2),
  // The slats there are now, then the ones still to come.
  later: row(10, 6.2, 2).map((slat, i) => ({ ...slat, kind: i < 6 ? "yours" : "coming" })),
  // The same set again and again, past the edges.
  projects: [0, 23.5].flatMap((y, i) =>
    [-9 * i, 21 - 9 * i, 42 - 9 * i, 63 - 9 * i, 84 - 9 * i].flatMap((from) =>
      row(3, 4.6, 1.6, from).map((slat) => ({ ...slat, y, height: 20.5 })),
    ),
  ),
  // Two doors.
  install: row(2, 39, 2),
  // One of many.
  person: row(10, 6.2, 2).map((slat, i) => ({ ...slat, kind: i === 3 ? "yours" : "other" })),
  // One slat a day, a week to a row.
  refund: Array.from({ length: legalConfig.refundDays }, (_, day) => {
    const height = 44 / Math.ceil(legalConfig.refundDays / 7);
    return {
      x: (day % 7) * 11.6,
      y: Math.floor(day / 7) * (height + 1),
      width: 9.6,
      height: height - 1,
    };
  }),
};

function Drawing({ slats }: { slats: Slat[] }) {
  return (
    <svg
      viewBox="0 0 80 44"
      aria-hidden="true"
      className="h-11 w-20 shrink-0 overflow-hidden rounded-[3px]"
    >
      {slats.map(({ x, y = 0, width, height = 44, kind = "yours" }) =>
        kind === "coming" ? (
          <rect
            key={x}
            x={x + 0.5}
            y={y + 0.5}
            width={width - 1}
            height={height - 1}
            rx={1}
            strokeDasharray="3 2.5"
            className="fill-none stroke-[#0f6b50] dark:stroke-[#5fd3a6]"
          />
        ) : (
          <rect
            key={`${x} ${y}`}
            x={x}
            y={y}
            width={width}
            height={height}
            rx={1.5}
            className={cn(
              kind === "yours" ? "fill-[#0f6b50] dark:fill-[#5fd3a6]" : "fill-foreground/12",
            )}
          />
        ),
      )}
    </svg>
  );
}

const terms = [
  ...proOffer.terms,
  {
    id: "refund",
    title: `${legalConfig.refundDays} days to change your mind`,
    detail: "Full refund, no reason needed",
  },
] as const;

export function Terms() {
  return (
    <ul className="space-y-4">
      {terms.map(({ id, title, detail }) => (
        <li key={id} className="flex items-center gap-5">
          <Drawing slats={drawings[id]} />
          <div>
            <p className="leading-6 font-semibold">{title}</p>
            <p className="text-[15px] leading-[21px] text-pretty text-muted-foreground">{detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
