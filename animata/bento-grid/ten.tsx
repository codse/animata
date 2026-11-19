import { cn } from "@/lib/utils";

const BentoCard = ({ children, className }: { children: React.ReactNode; className?: string }) => {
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
};

export default function Ten() {
  return (
    <div className="p-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:grid-rows-3">
        <BentoCard className="bg-amber-300 text-amber-950">
          <div className="flex flex-col">Add Widget</div>
        </BentoCard>

        <BentoCard className="bg-purple-300 text-purple-950 sm:col-span-2 sm:row-span-2">
          <div className="flex flex-col">Another Section</div>
        </BentoCard>

        <BentoCard className="bg-violet-300 text-violet-950">
          <div className="flex flex-col">Another Section</div>
        </BentoCard>

        <BentoCard className="bg-green-300 text-green-950">
          <div className="flex flex-col">Meal Planner</div>
        </BentoCard>

        <BentoCard className="bg-lime-300 text-lime-950 sm:row-span-2">
          <div className="flex flex-col">Something</div>
        </BentoCard>

        <BentoCard className="bg-yellow-300 text-yellow-950 sm:col-span-2">
          <div className="flex flex-col">Grocery List</div>
        </BentoCard>

        <BentoCard className="bg-muted">
          <div className="flex flex-col">Add Widget</div>
        </BentoCard>

        <BentoCard className="bg-lime-300 text-lime-950">
          <div className="flex flex-col">Add Widget</div>
        </BentoCard>

        <BentoCard className="bg-amber-300 text-amber-950">
          <div className="flex flex-col">Add Widget</div>
        </BentoCard>

        <BentoCard className="bg-muted sm:col-span-2">
          <div className="flex flex-col">Add Widget</div>
        </BentoCard>
      </div>
    </div>
  );
}
