import { cn } from "@/lib/utils";

export default function Report({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex size-52 flex-col gap-2 overflow-hidden rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06] transition-shadow",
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
