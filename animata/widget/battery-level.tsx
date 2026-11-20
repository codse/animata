import { AppleIcon, Laptop, Phone, Watch } from "lucide-react";

import DonutChart from "@/animata/graphs/donut-chart";
import { cn } from "@/lib/utils";

const items = [
  {
    level: 100,
    icon: AppleIcon,
  },
  {
    level: 40,
    icon: Phone,
  },
  {
    level: 80,
    icon: Laptop,
  },
  {
    level: 20,
    icon: Watch,
  },
];

export default function BatteryLevel({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "grid size-52 grid-cols-2 grid-rows-2 place-items-center rounded-4xl [corner-shape:squircle] bg-zinc-900 p-4 text-white shadow-[0_0_0_1px_rgb(255_255_255/0.06),inset_0_1px_0_rgb(255_255_255/0.06),0_16px_32px_-12px_rgb(0_0_0/0.35)]",
        className,
      )}
    >
      {items.map((item, index) => {
        return (
          <DonutChart
            progress={item.level}
            circleWidth={10}
            progressWidth={10}
            size={76}
            className="relative flex items-center justify-center"
            key={`item_${index}`}
            trackClassName="text-green-500/50 text-green-100/30"
          >
            <item.icon className="absolute" size={24} />
          </DonutChart>
        );
      })}
    </div>
  );
}
