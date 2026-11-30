import { cn } from "@/lib/utils";

export default function WideCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-auto w-[432px] max-w-full items-center gap-3 rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06] transition-shadow",
        className,
      )}
    >
      <img
        src="https://images.unsplash.com/photo-1634893661513-d6d1f579fc63?q=80&w=400&auto=format&fit=crop&ixlib=rb-4.0.3"
        alt="placeholder"
        className="size-12 shrink-0 rounded-lg object-cover"
      />
      <div className="flex flex-1 flex-col gap-2">
        <div className="h-2 w-1/2 rounded-md bg-muted-foreground/25" />
        <div className="h-2 w-3/4 rounded-md bg-muted" />
        <div className="h-2 w-3/5 rounded-md bg-muted" />
      </div>
      <button
        type="button"
        aria-label="Action"
        className="w-8 shrink-0 rounded-md bg-green-500 p-2 dark:bg-green-600"
      >
        <span className="block h-1.5 rounded-sm bg-muted" />
      </button>
    </div>
  );
}
