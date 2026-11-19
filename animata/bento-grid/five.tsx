import { cn } from "@/lib/utils";

function BentoCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden rounded-xl p-6 text-lg font-semibold leading-tight",
        className,
      )}
    >
      {children}
    </div>
  );
}

export default function Five() {
  return (
    <div className="grid w-full min-w-[90cqw] grid-cols-1 gap-4 sm:grid-cols-3 sm:grid-rows-3">
      <BentoCard className="bg-yellow-300 text-yellow-950 sm:col-span-2">
        <div className="flex flex-col">Grocery List</div>
      </BentoCard>

      <BentoCard className="bg-green-300 text-green-950 sm:row-span-3">
        <div className="flex flex-col">Meal Planner</div>
      </BentoCard>

      <BentoCard className="bg-red-300 text-red-950 sm:col-span-1 sm:row-span-2">
        <div className="flex flex-col">Something</div>
      </BentoCard>

      <BentoCard className="bg-purple-300 text-purple-950">
        <div className="flex flex-col">Another Section</div>
      </BentoCard>

      <BentoCard className="bg-muted sm:col-start-2">
        <div className="flex flex-col">Add Widget</div>
      </BentoCard>
    </div>
  );
}
