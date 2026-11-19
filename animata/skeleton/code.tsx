import { CodeIcon } from "lucide-react";

export default function Code() {
  return (
    <div className="flex size-52 flex-col gap-3 rounded-xl border bg-card p-4 text-card-foreground shadow-sm transition-shadow hover:shadow-md">
      <CodeIcon className="size-6 text-blue-500 dark:text-blue-400" />
      <div className="flex flex-1 flex-col justify-center gap-2">
        <div className="h-2 w-1/2 rounded-md bg-muted" />
        <div className="h-2 w-3/4 rounded-md bg-muted-foreground/25" />
        <div className="h-2 w-3/5 rounded-md bg-muted" />
      </div>
    </div>
  );
}
