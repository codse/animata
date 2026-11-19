"use client";

import { motion } from "motion/react";

interface NotificationCardProps {
  aiName?: string;
  userName?: string;
  paperTopic?: string;
  doctorName?: string;
  earnings?: string;
  weekTotal?: string;
}

export default function NotifyUserInfo({
  aiName = "AI name",
  userName = "User",
  paperTopic = "general topic",
  doctorName = "AI Doctor",
  earnings = "$0.20c",
  weekTotal = "$400",
}: NotificationCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: 0.5,
        type: "spring",
        stiffness: 100,
        damping: 10,
        duration: 0.6,
      }}
      className="relative w-[420px] max-w-full overflow-hidden rounded-4xl [corner-shape:squircle] bg-card p-6 text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]"
      role="alert"
      aria-live="polite"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          delay: 0.7,
          duration: 0.3,
        }}
        className="relative mb-4 flex items-center"
      >
        <div className="relative mr-3">
          <div className="flex size-8 items-center justify-center rounded-md bg-green-800 text-[15px] font-semibold text-white">
            {aiName[0]}
          </div>
        </div>

        <span className="text-[15px] font-semibold text-muted-foreground">{aiName}</span>
      </motion.div>

      <div className="relative">
        <motion.div
          initial={{ height: 0 }}
          animate={{ height: "calc(100% - 20px)" }}
          transition={{
            delay: 1.0,
            duration: 0.6,
            ease: "easeInOut",
          }}
          className="absolute left-[14px] top-0 mt-3 w-1 bg-muted"
        />

        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          transition={{
            delay: 1.0,
            duration: 0.8,
            type: "tween",
          }}
          style={{ overflow: "hidden" }}
        >
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 1.2,
              duration: 0.6,
            }}
            className="mb-4 ml-11 text-[15px] text-foreground"
          >
            <p>
              Hey {userName}, your paper on {paperTopic} was used by{" "}
              <span className="text-green-700 underline dark:text-green-400">{doctorName}</span> to
              give an assessment to a patient today.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              delay: 1.4,
              duration: 0.6,
            }}
            className="ml-11 rounded-xl [corner-shape:squircle] bg-muted p-3"
          >
            <div className="flex items-start">
              <p className="text-[13px] text-muted-foreground">
                You&apos;ve earned {earnings} because a new doctor LLM used your knowledge. This
                week&apos;s total: {weekTotal}.
              </p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}
