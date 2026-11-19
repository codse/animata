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
        "grid size-52 grid-cols-2 grid-rows-2 place-items-center rounded-4xl [corner-shape:squircle] bg-card p-4 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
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
            trackClassName="text-green-500/20"
          >
            <item.icon className="absolute" size={24} />
          </DonutChart>
        );
      })}
    </div>
  );
}
