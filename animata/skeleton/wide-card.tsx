import { cn } from "@/lib/utils";

export default function WideCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex h-auto w-[432px] max-w-full items-center gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-sm transition-shadow hover:shadow-md",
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
