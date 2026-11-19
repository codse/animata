export default function List() {
  return (
    <div className="flex size-52 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-sm transition-shadow hover:shadow-md">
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
