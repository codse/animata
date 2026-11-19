import { cn } from "@/lib/utils";

interface TiltCardProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
}
export default function TiltCard({ title, className }: TiltCardProps) {
  return (
    <div
      className={cn(
        "max-h-fit transform rounded-full border-2 border-border bg-muted p-2 px-6 text-foreground transition-all duration-500 ease-out hover:-rotate-2 hover:scale-110 hover:shadow-lg",
        className,
      )}
    >
      <span className="text-xl">{title}</span>
    </div>
  );
}
