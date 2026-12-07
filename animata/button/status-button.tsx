"use client";

import { CheckCircle2, CircleDashed } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

const wait = async (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default function StatusButton() {
  const [status, setStatus] = useState<"loading" | "Add to cart" | "Added to cart">();
  const isEnabled = !status || status === "Add to cart";

  const changeStatus = async () => {
    if (!isEnabled) {
      return;
    }

    setStatus("loading");
    await wait(1500);
    setStatus("Added to cart");
    await wait(1500);
    setStatus("Add to cart");
  };

  return (
    <button
      type="button"
      onClick={changeStatus}
      disabled={!isEnabled}
      className="group/status relative h-12 min-w-40 overflow-hidden rounded-full bg-teal-500 px-6 text-sm font-semibold text-white transition-colors duration-300 hover:bg-teal-600"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={status}
          initial={{ opacity: 0, y: -15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 15 }}
          transition={{ duration: 0.075 }}
          className="flex items-center justify-center gap-2"
        >
          {status === "Added to cart" && (
            <motion.span
              className="h-fit w-fit"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.075, type: "spring" }}
            >
              <CheckCircle2 className="size-4 fill-white stroke-teal-500 group-hover/status:stroke-teal-600" />
            </motion.span>
          )}

          {status === "loading" ? (
            <CircleDashed className="size-4 animate-spin" />
          ) : (
            (status ?? "Add to cart")
          )}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}
