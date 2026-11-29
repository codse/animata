"use client";

import { CircleAlert } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export default function Modal({ modalSize = "lg" }: { modalSize?: "sm" | "lg" }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="h-9 rounded-md bg-indigo-800 px-4 text-sm font-medium text-white transition-opacity hover:opacity-90"
      >
        Open Modal
      </button>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-scroll p-8">
            <button
              type="button"
              aria-label="Close modal"
              className="absolute inset-0 cursor-pointer border-0 bg-black/20 backdrop-blur"
              onClick={() => setIsOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="modal-title"
              initial={{ scale: 0.95, opacity: 0, rotate: "180deg" }}
              animate={{
                scale: 1,
                opacity: 1,
                rotate: "0deg",
                transition: {
                  type: "spring",
                  bounce: 0.25,
                },
              }}
              exit={{ scale: 0.95, opacity: 0, rotate: "180deg" }}
              className={cn(
                "relative z-10 w-full max-w-lg cursor-default overflow-hidden rounded-xl bg-linear-to-r from-indigo-500 via-purple-500 to-indigo-500 p-6 text-white shadow-lg",
                {
                  "max-w-sm": modalSize === "sm",
                },
              )}
            >
              <div className="flex flex-col gap-3">
                <CircleAlert className="mx-auto text-white" size={40} />
                <h3 id="modal-title" className="text-center text-lg font-semibold leading-tight">
                  Welcome to the modal!
                </h3>
                <p className="mb-1 text-center text-[15px] text-white/80">
                  Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor
                  incididunt ut labore et dolore magna.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="h-9 w-full rounded-md bg-transparent px-4 text-sm font-medium text-white transition-colors hover:bg-white/30"
                  >
                    Close!
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="h-9 w-full rounded-md bg-white px-4 text-sm font-medium text-indigo-600 transition-opacity hover:opacity-80"
                  >
                    Understood!
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
