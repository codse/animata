"use client";

import { AnimatePresence, motion } from "motion/react";
import type React from "react";
import { useState } from "react";

import { cn } from "@/lib/utils";

export interface AnimatedFollowButtonProps {
  initialText: React.ReactElement | string; // Text or element displayed initially
  changeText: React.ReactElement | string; // Text or element displayed after the button is clicked
  className?: string; // ClassName prop for custom button styling
  changeTextClassName?: string; // ClassName prop for custom styling of changeText
  animationType?:
    | "up-to-down"
    | "down-to-up"
    | "left-to-right"
    | "right-to-left"
    | "zoom-in"
    | "zoom-out"; // Prop to define animation type
}

const AnimatedFollowButton: React.FC<AnimatedFollowButtonProps> = ({
  initialText,
  changeText,
  className,
  changeTextClassName,
  animationType = "up-to-down", // Set default animation to "up-to-down"
}) => {
  const [isClicked, setIsClicked] = useState<boolean>(false); // Track button click state

  // Determine animation settings based on animationType prop
  const getAnimation = () => {
    switch (animationType) {
      case "down-to-up":
        return { initial: { y: 20 }, animate: { y: 0 }, exit: { y: 20 } }; // Down to up animation
      case "left-to-right":
        return { initial: { x: -20 }, animate: { x: 0 }, exit: { x: -20 } }; // Left to right animation
      case "right-to-left":
        return { initial: { x: 20 }, animate: { x: 0 }, exit: { x: 20 } }; // Right to left animation
      case "zoom-in":
        return { initial: { scale: 0.8 }, animate: { scale: 1 }, exit: { scale: 0.8 } }; // Zoom in animation
      case "zoom-out":
        return { initial: { scale: 1.2 }, animate: { scale: 1 }, exit: { scale: 1.2 } }; // Zoom out animation
      default:
        return { initial: { y: -20 }, animate: { y: 0 }, exit: { y: -20 } }; // Default: Up to down animation
    }
  };

  const animation = getAnimation(); // Get animation settings based on the selected type

  return (
    <AnimatePresence mode="wait">
      {isClicked ? (
        <motion.button
          className={cn(
            "relative flex h-12 min-w-40 items-center justify-center overflow-hidden rounded-full text-sm font-semibold",
            className,
          )}
          onClick={() => setIsClicked(false)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.span
            key="clicked"
            className={cn(
              "relative flex h-full w-full items-center justify-center px-6",
              changeTextClassName,
            )}
            {...animation}
          >
            {changeText}
          </motion.span>
        </motion.button>
      ) : (
        <motion.button
          className={cn(
            "relative flex h-12 min-w-40 cursor-pointer items-center justify-center overflow-hidden rounded-full text-sm font-semibold",
            className,
          )}
          onClick={() => setIsClicked(true)}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.span
            key="not-clicked"
            className="relative flex items-center justify-center px-6"
            {...animation}
          >
            {initialText}
          </motion.span>
        </motion.button>
      )}
    </AnimatePresence>
  );
};

export default AnimatedFollowButton;
