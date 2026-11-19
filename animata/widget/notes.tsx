import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type NotesCardProps = {
  className?: string;
  title?: string;
  children?: ReactNode;
};

export function NotesCard({ className, title = "Note", children }: NotesCardProps) {
  return (
    <div
      className={cn(
        "flex size-52 flex-col rounded-4xl [corner-shape:squircle] bg-[#fced99] p-4 font-sans shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-amber-100/90",
        className,
      )}
    >
      <p className="shrink-0 text-[15px] font-semibold leading-none text-zinc-950">{title}</p>
      <div className="mt-3 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto text-[13px] leading-snug text-zinc-800">
        {children}
      </div>
    </div>
  );
}

export type NotesProps = {
  className?: string;
  title?: string;
  lines?: string[];
};

const DEFAULT_LINES = [
  "Has worked with ABC for the last 10 years",
  "Built two dozen web apps",
  "Latest work is live in stores",
  "A cool guy",
];

export default function Notes({
  className,
  title = "About John",
  lines = DEFAULT_LINES,
}: NotesProps) {
  return (
    <NotesCard className={className} title={title}>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </NotesCard>
  );
}
