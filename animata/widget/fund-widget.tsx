"use client";

import type { PanInfo } from "motion/react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type Fund = {
  value: string;
  change: number;
  label: string;
};

interface FundWidgetProps {
  /**
   * The array which contains all the funds with their value, changes, and label.
   */
  funds: Fund[];

  /**
   * Class name for the background element.
   */
  backgroundClassName?: string;

  /**
   * Class name for the container element.
   */
  containerClassName?: string;
}

export default function FundWidget({
  funds = [
    { value: "2.7Cr", change: 12, label: "Stocks" },
    { value: "3.5Cr", change: -8, label: "Funds" },
    { value: "1.2Cr", change: 6, label: "Deposits" },
  ],
  backgroundClassName,
  containerClassName,
}: FundWidgetProps) {
  const len = funds.length;

  const [[activeDiv, direction], setDirection] = useState([0, 0]);
  const [dragDistance, setDragDistance] = useState(0);

  useEffect(() => {
    if (dragDistance !== 0) {
      const timer = setTimeout(() => {
        setDragDistance(0);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [dragDistance]);

  const sliderVariants = {
    incoming: (direction: number) => ({
      y: direction > 0 ? "100%" : "-100%",
      scale: 1.0,
      opacity: 0,
    }),
    active: { y: 0, scale: 1, opacity: 1 },
    exit: (direction: number) => ({
      y: direction > 0 ? "-100%" : "100%",
      scale: 1,
      opacity: 0.2,
    }),
  };

  const sliderTransition = {
    duration: 0.5,
    ease: [0.56, 0.03, 0.12, 1.04] as [number, number, number, number],
  };

  const swipeToAction = (direction: number) => {
    const newDiv = activeDiv + direction;
    if (newDiv < 0 || newDiv >= len) return;

    setDirection([newDiv, direction]);
  };

  const draghandler = (dragInfo: PanInfo) => {
    const dragDistanceY = dragInfo.offset.y;
    const swipeThreshold = 20;

    if (dragDistanceY > swipeThreshold) {
      swipeToAction(-1);
    } else if (dragDistanceY < -swipeThreshold) {
      swipeToAction(1);
    }

    setDragDistance(0);
  };

  const skipToDiv = (divId: number) => {
    let changeDirection = 1;
    if (divId > activeDiv) {
      changeDirection = 1;
    } else if (divId < activeDiv) {
      changeDirection = -1;
    }
    setDirection([divId, changeDirection]);
  };

  const blurValue = Math.min(Math.abs(dragDistance / 20), 10);
  const rotateYValue = Math.min(dragDistance / 10, 15);

  const fund = funds[activeDiv];

  return (
    <div
      className={cn(
        "relative flex size-52 overflow-clip rounded-4xl [corner-shape:squircle] bg-card p-4 font-sans text-card-foreground shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)] dark:bg-foreground/[0.06]",
        backgroundClassName,
        containerClassName,
      )}
    >
      <div className="relative min-w-0 flex-1">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={activeDiv}
            custom={direction}
            className="absolute inset-0 flex flex-col"
            variants={sliderVariants}
            initial="incoming"
            animate="active"
            transition={sliderTransition}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={1}
            onDragEnd={(_, dragInfo) => draghandler(dragInfo)}
            onDrag={(_event, info) => setDragDistance(info.offset.y)}
            style={{
              filter: `blur(${blurValue}px)`,
              transform: `rotateY(${rotateYValue}deg)`,
            }}
          >
            <p className="text-[15px] font-semibold leading-none text-foreground">{fund.label}</p>
            <div className="mt-auto">
              <p className="text-[34px] font-semibold leading-none tabular-nums tracking-tight text-foreground">
                {fund.value}
              </p>
              <p
                className={cn(
                  "mt-2 text-[22px] font-normal leading-none tabular-nums tracking-tight",
                  fund.change < 0 ? "text-red-500" : "text-green-500",
                )}
              >
                {fund.change}% {fund.change < 0 ? <>&#8595;</> : <>&#8593;</>}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex w-4 shrink-0 flex-col items-center justify-center">
        {funds.map((_, index) => {
          return (
            <motion.span
              key={index}
              className={cn(
                "my-1 w-2 rounded-full",
                index === activeDiv ? "bg-foreground" : "bg-muted-foreground",
              )}
              initial={{ height: 8 }}
              animate={{ height: index === activeDiv ? 30 : 8 }}
              onClick={() => skipToDiv(index)}
            />
          );
        })}
      </div>
    </div>
  );
}
