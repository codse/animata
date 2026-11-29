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

export default function Four() {
  return (
    <div className="p-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:grid-rows-3">
        <BentoCard className="bg-blue-300 text-blue-950 sm:col-span-2">
          <div className="flex flex-col">Grocery List</div>
        </BentoCard>

        <BentoCard className="bg-green-300 text-green-950">
          <div className="flex flex-col">Meal Planner</div>
        </BentoCard>

        <BentoCard className="bg-muted sm:col-span-1 sm:row-span-2">
          <div className="flex flex-col">Something Cool</div>
        </BentoCard>

        <BentoCard className="bg-red-300 text-red-950 sm:col-span-2 sm:row-span-2">
          <div className="flex flex-col">Another Thing</div>
        </BentoCard>
      </div>
    </div>
  );
}
