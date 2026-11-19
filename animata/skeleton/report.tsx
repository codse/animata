import { cn } from "@/lib/utils";

export default function Report({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex size-52 flex-col gap-2 overflow-hidden rounded-xl border bg-card p-4 text-card-foreground shadow-sm transition-shadow hover:shadow-md",
        className,
      )}
    >
      <div className="mb-1 flex items-center justify-between border-b pb-3">
        <span className="text-[15px] font-semibold leading-none">Report</span>

        <span className="inline-block w-fit rounded-md bg-blue-600 px-2 py-1 text-center text-[13px] font-semibold leading-none text-white">
          CSV
        </span>
      </div>

      {Array.from({ length: 6 }).map((_, i) => (
        <div className="h-2 w-full shrink-0 rounded-md bg-muted" key={`item-${i}`} />
      ))}
      <div className="h-2 w-1/2 shrink-0 rounded-md bg-muted" />
    </div>
  );
}
