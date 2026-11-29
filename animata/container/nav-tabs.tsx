"use client";

import { motion } from "motion/react";
import { useState } from "react";

import { cn } from "@/lib/utils";

interface TabProps {
  text: string;
  selected: boolean;
  setSelected: React.Dispatch<React.SetStateAction<string>>;
}

export default function NavTabs({ tabs }: { tabs: string[] }) {
  const [selected, setSelected] = useState<string>(tabs[0]);

  return (
    <div className="flex min-h-11 flex-wrap items-center justify-center gap-1 rounded-full bg-muted p-1">
      {tabs.map((tab) => (
        <Tab text={tab} selected={selected === tab} setSelected={setSelected} key={tab} />
      ))}
    </div>
  );
}

const Tab = ({ text, selected, setSelected }: TabProps) => {
  return (
    <button
      type="button"
      onClick={() => setSelected(text)}
      className={cn(
        "relative h-9 rounded-full px-4 text-sm font-medium transition-colors",
        selected ? "text-white" : "text-muted-foreground hover:text-foreground",
      )}
    >
      <span className="relative z-10 block min-w-20">{text}</span>
      {selected && (
        <motion.span
          layoutId="tabs"
          transition={{ type: "spring", duration: 0.5 }}
          className="absolute inset-0 rounded-full bg-linear-to-r from-indigo-600 to-pink-600"
        />
      )}
    </button>
  );
};
