import { Bot } from "lucide-react";

import BarChart from "@/animata/graphs/bar-chart";
import AvatarList from "@/animata/list/avatar-list";
import Report from "@/animata/skeleton/report";
import WideCard from "@/animata/skeleton/wide-card";
import Counter from "@/animata/text/counter";
import Ticker from "@/animata/text/ticker";
import TypingText from "@/animata/text/typing-text";
import { cn } from "@/lib/utils";

// #region placeholder
function BoldCopy({
  text = "animata",
  className,
  textClassName,
  backgroundTextClassName,
}: {
  text: string;
  className?: string;
  textClassName?: string;
  backgroundTextClassName?: string;
}) {
  if (!text?.length) {
    return null;
  }

  return (
    <div
      className={cn(
        "group/bento relative flex items-center justify-center bg-background px-2 py-2 md:px-6 md:py-4",
        className,
      )}
    >
      <div
        className={cn(
          "text-4xl font-semibold uppercase tracking-tight text-foreground/15 transition-all group-hover/bento:opacity-50 md:text-6xl",
          backgroundTextClassName,
        )}
      >
        {text}
      </div>
      <div
        className={cn(
          "absolute text-[15px] font-semibold uppercase tracking-tight text-foreground transition-all group-hover/bento:text-4xl md:text-[22px] group-hover/bento:md:text-6xl",
          textClassName,
        )}
      >
        {text}
      </div>
    </div>
  );
}

function BentoCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative h-full w-full overflow-hidden rounded-xl p-6", className)}>
      {children}
    </div>
  );
}

function FeatureOne() {
  return (
    <BentoCard className="flex flex-col bg-yellow-300 text-yellow-950">
      <div className="text-lg font-semibold leading-tight text-yellow-800">Highly rated</div>
      <div className="mt-auto flex justify-end">
        <div className="text-4xl font-semibold tabular-nums tracking-tight text-yellow-950/70 md:text-6xl">
          <Ticker value="4.8" />
        </div>{" "}
        <sup className="text-lg text-yellow-800">★</sup>
      </div>
    </BentoCard>
  );
}

function FeatureTwo() {
  return (
    <BentoCard className="relative flex flex-col overflow-visible bg-violet-500 sm:col-span-2">
      <strong className="text-[34px] font-semibold leading-tight tabular-nums tracking-tight text-white">
        <Counter targetValue={179} format={(v) => `${+Math.ceil(v)}k+ students`} />
      </strong>
      <div className="ml-4 mt-auto">
        <AvatarList size="sm" className="py-0" />
      </div>
    </BentoCard>
  );
}

function FeatureThree() {
  return (
    <BentoCard className="flex flex-col bg-orange-300 text-orange-950">
      <Bot className="size-8 md:size-12" />
      <strong className="mt-2 inline-block text-lg font-semibold leading-tight">
        Integrated AI
      </strong>

      <div className="mt-auto">
        <div className="text-[13px] font-medium">What is 4 times 4?</div>
        <div className="text-[15px] font-semibold">
          <TypingText text="4 times 4 is 16" waitTime={2000} alwaysVisibleCount={0} />
        </div>
      </div>
    </BentoCard>
  );
}

function FeatureFour() {
  return (
    <BentoCard className="flex items-center gap-4 bg-lime-300 text-lime-950 sm:col-span-2 md:flex-row-reverse">
      <div className="text-lg font-semibold leading-tight text-lime-800">
        Generate progress report
      </div>
      <div className="relative max-h-32 shrink-0 overflow-hidden">
        <Report className="size-auto w-40 border-none shadow-none hover:shadow-none" />
      </div>
    </BentoCard>
  );
}

function FeatureFive() {
  return (
    <BentoCard className="flex flex-col items-center justify-center bg-muted sm:col-span-2">
      <BoldCopy text="EDU" className="bg-transparent" />
    </BentoCard>
  );
}

function FeatureSix() {
  return (
    <BentoCard className="bg-green-200 text-green-950">
      <BarChart
        items={[
          {
            progress: 30,
            label: "Jan",
            className: "rounded-md bg-green-400",
          },
          { progress: 70, label: "S", className: "rounded-md bg-green-400" },
          { progress: 60, label: "M", className: "rounded-md bg-green-400" },
          { progress: 90, label: "T", className: "rounded-md bg-green-400" },
          { progress: 10, label: "W", className: "rounded-md bg-green-400" },
          { progress: 20, label: "Th", className: "rounded-md bg-green-400" },
          { progress: 30, label: "F", className: "rounded-md bg-green-400" },
          { progress: 90, label: "Sa", className: "rounded-md bg-green-400" },
        ]}
        height={100}
      />
      <div className="mt-2 text-center text-lg font-semibold leading-tight">Weekly review</div>
    </BentoCard>
  );
}

function FeatureSeven() {
  return (
    <BentoCard className="flex flex-col gap-2 bg-rose-300 text-rose-950">
      <div className="w-full -rotate-1 rounded-full border-rose-400 bg-rose-400 py-2 text-center text-[15px] font-medium text-white md:-rotate-3">
        Javascript
      </div>
      <div className="w-full rotate-1 rounded-full border-rose-400 bg-rose-400 py-2 text-center text-[15px] font-medium text-white md:rotate-3">
        ReactJS
      </div>
      <div className="w-full rounded-full border-rose-400 bg-rose-400 py-2 text-center text-[15px] font-medium text-white">
        NextJS
      </div>
    </BentoCard>
  );
}

function FeatureEight() {
  return (
    <BentoCard className="relative flex flex-col bg-blue-200 sm:col-span-2">
      <WideCard className="w-full" />
      <div className="mt-4">
        <div className="text-lg font-semibold text-blue-800">Daily reminders</div>
        <p className="text-[15px] text-blue-950">
          Our daily reminder helps you keep focused on your goals.
        </p>
      </div>
    </BentoCard>
  );
}

// #endregion

export default function Eight() {
  return (
    <div className="full-content w-full min-w-0">
      <div className="grid w-full min-w-0 grid-cols-1 gap-4 sm:grid-cols-4 sm:grid-rows-3">
        <FeatureOne />
        <FeatureTwo />
        <FeatureThree />
        <FeatureFour />
        <FeatureFive />
        <FeatureSix />
        <FeatureSeven />
        <FeatureEight />
      </div>
    </div>
  );
}
