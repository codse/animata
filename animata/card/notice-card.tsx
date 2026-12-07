"use client";

import { motion } from "motion/react";
import { useState } from "react";

import { cn } from "@/lib/utils";

interface NoticeCardProps {
  acceptText?: string;
  title?: string;
  description?: string;
}

export default function NoticeCard({
  acceptText = "Accept",
  title = "To your attention!",
  description = "Due to severe weather conditions, we will be closed from 11th to 14th of January.",
}: NoticeCardProps) {
  const [isAccepted, setIsAccepted] = useState<boolean>(false);

  const handleClick = () => {
    setIsAccepted(!isAccepted);
  };

  const bgClass = isAccepted
    ? "bg-green-300 dark:bg-green-800"
    : "bg-linear-to-r from-muted via-muted to-green-100 dark:to-green-950";

  return (
    <div className="relative w-72">
      <motion.div
        className="absolute inset-0 rounded-4xl [corner-shape:squircle] bg-card shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]"
        animate={{ scale: isAccepted ? 0.97 : 1 }}
        transition={{
          duration: 0.5,
          ease: "easeInOut",
          repeat: 1,
          repeatType: "reverse",
        }}
      />

      <button
        type="button"
        className="relative z-10 w-full rounded-4xl [corner-shape:squircle] border-0 bg-transparent p-6 text-center text-card-foreground"
        onClick={handleClick}
      >
        <div className="flex flex-col items-center">
          <svg
            className="size-10"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 246.027 246.027"
          >
            <path
              d="M242.751,196.508L143.937,25.358c-4.367-7.564-12.189-12.081-20.924-12.081c-8.735,0-16.557,4.516-20.924,12.081
            L3.276,196.508c-4.368,7.564-4.368,16.596,0,24.161s12.189,12.081,20.924,12.081h197.629c8.734,0,16.556-4.516,20.923-12.08
            C247.119,213.105,247.118,204.073,242.751,196.508z M123.014,204.906c-8.672,0-15.727-7.055-15.727-15.727
            c0-8.671,7.055-15.726,15.727-15.726s15.727,7.055,15.727,15.726C138.74,197.852,131.685,204.906,123.014,204.906z M138.847,137.68
            c0,8.73-7.103,15.833-15.833,15.833s-15.833-7.103-15.833-15.833V65.013c0-4.142,3.358-7.5,7.5-7.5h16.667
            c4.143,0,7.5,3.358,7.5,7.5V137.68z"
            />
          </svg>

          <h2 className="mt-3 text-lg font-semibold leading-tight">{title}</h2>

          <p className="mt-2 text-[15px] text-muted-foreground">{description}</p>

          <div
            className={cn(
              "relative mt-6 flex h-12 w-full cursor-pointer items-center rounded-xl [corner-shape:squircle] px-1 transition-colors duration-300",
              bgClass,
            )}
          >
            <div
              className={cn(
                "h-10 w-1/2 transform rounded-md bg-card shadow-sm transition-transform duration-500",
                isAccepted && "translate-x-full",
              )}
            />

            <span
              className={cn(
                "absolute right-4 flex transform items-center gap-1 text-[15px] font-semibold text-green-800 transition-transform duration-500 dark:text-green-300",
                isAccepted ? "opacity-0" : "opacity-100",
              )}
            >
              <svg
                className="size-5"
                xmlns="http://www.w3.org/2000/svg"
                fill="currentColor"
                viewBox="0 0 48 48"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="m24 8-2.83 2.83L32.34 22H8v4h24.34L21.17 37.17 24 40l16-16z"
                />
              </svg>
              {acceptText}
            </span>
          </div>
        </div>
      </button>
    </div>
  );
}
