export default function List() {
  return (
    <div className="flex size-52 flex-col gap-3 rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06] transition-shadow">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={`item-${i}`} className="flex w-full items-center justify-between gap-2">
          <div className="size-2 rounded-full bg-muted" />
          <div className="size-3 rounded-xs bg-muted" />
          <div className="h-2 flex-1 rounded-md bg-muted" />
        </div>
      ))}

      <div className="mt-auto flex w-full justify-end gap-2">
        <button
          type="button"
          aria-label="Confirm"
          className="w-2/5 rounded-md bg-green-500 p-2 dark:bg-green-600"
        >
          <span className="block h-1.5 rounded-sm bg-muted" />
        </button>

        <button type="button" aria-label="Dismiss" className="w-1/5 rounded-md bg-muted p-2">
          <span className="block h-1.5 rounded-sm bg-muted-foreground/25" />
        </button>
      </div>
    </div>
  );
}
