export default function CookieBanner() {
  return (
    <div className="flex size-52 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-sm transition-shadow hover:shadow-md">
      <div className="flex flex-1 flex-col justify-center gap-2">
        <div className="h-2 w-1/2 rounded-md bg-muted-foreground/25" />
        <div className="h-2 w-3/4 rounded-md bg-muted" />
        <div className="h-2 w-3/5 rounded-md bg-muted" />
      </div>
      <button
        type="button"
        aria-label="Accept cookies"
        className="w-full rounded-md bg-blue-500 p-2 dark:bg-blue-600"
      >
        <span className="block h-1.5 rounded-sm bg-muted" />
      </button>
    </div>
  );
}
