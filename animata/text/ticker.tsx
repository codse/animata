"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useTransform,
  useVelocity,
} from "motion/react";
import { useCallback, useLayoutEffect, useRef } from "react";

import { cn } from "@/lib/utils";

// Each reel spins through this many full turns before it lands, like a slot machine.
const TURNS = 2;

function Reel({
  value,
  index,
  delay,
  className,
  getHeight,
  isInView,
}: {
  value: string;
  index: number;
  getHeight: () => number;
  className?: string;
  delay?: number;
  isInView: boolean;
}) {
  const y = useMotionValue(0);
  // Fast-spinning digits smear; the blur fades as the reel slows into place.
  const velocity = useVelocity(y);
  const filter = useTransform(velocity, (v) => `blur(${Math.min(Math.abs(v) / 900, 2.5)}px)`);
  const landed = useRef<number | null>(null);

  const isRaw = String(+value) !== value;

  useLayoutEffect(() => {
    if (!isInView || isRaw) return;

    const height = getHeight();
    if (!height) return;

    const digit = +value;
    // Without a delay the number shows at once, so there is no wrong-number flash.
    if (!delay) {
      y.jump(-height * digit);
      landed.current = digit;
      return;
    }

    // Start from the digit on show (0 on first spin), and land TURNS turns later.
    y.jump(-height * (landed.current ?? 0));
    landed.current = digit;
    const controls = animate(y, -height * (TURNS * 10 + digit), {
      delay: delay / 1000,
      // Left to right, each reel spins a little longer, so they stop one after another.
      duration: 1.1 + index * 0.16,
      // Quick start, long slow-down, and a slight overshoot as the reel catches.
      ease: [0.12, 0.7, 0.2, 1.03],
    });
    return () => controls.stop();
  }, [value, isRaw, isInView, y, getHeight, index, delay]);

  if (isRaw) {
    return <span>{value}</span>;
  }

  // Static digit until in view so overflow strip never shows a wall of 0–9.
  if (!isInView) {
    return <span className={className}>{value}</span>;
  }

  return (
    <motion.div style={{ y, filter }}>
      {Array.from({ length: (TURNS + 1) * 10 }).map((_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the strip is a fixed sequence of digits
        <div className={className} key={i}>
          {i % 10}
        </div>
      ))}
    </motion.div>
  );
}

export default function Ticker({
  value,
  delay,
  className,
  numberClassName,
}: {
  value: string;
  className?: string;
  numberClassName?: string;
  delay?: number;
}) {
  const parts = String(value).trim().split("");
  const divRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(divRef, { once: true });
  // Layout height, not the on-screen box: inside a scaled parent the box shrinks, but the digit
  // strip still moves in unscaled pixels, so a scaled height would stop it between digits.
  const getHeight = useCallback(() => divRef.current?.offsetHeight ?? 0, []);

  return (
    <div
      className={cn(
        "relative overflow-hidden whitespace-pre tabular-nums text-foreground",
        className,
      )}
    >
      <div className="absolute inset-0 flex min-w-fit">
        {parts.map((part, index) => (
          <Reel
            getHeight={getHeight}
            index={index}
            key={index}
            value={part}
            className={numberClassName}
            delay={delay}
            isInView={isInView}
          />
        ))}
      </div>
      <div ref={divRef} className="invisible min-w-fit">
        {value}
      </div>
    </div>
  );
}
