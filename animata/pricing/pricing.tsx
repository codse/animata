"use client";

import { AnimatePresence, motion } from "motion/react";
import type React from "react";
import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface Plan {
  name: string;
  monthlyPrice: string;
  yearlyPrice: string;
  popular?: boolean;
}

interface PricingProps {
  plans: Plan[];
  onPlanSelect?: (plan: string) => void;
  onCycleChange?: (cycle: "Monthly" | "Yearly") => void;
  width?: "sm" | "md" | "lg" | "xl";
  outerRadius?: "normal" | "rounded" | "moreRounded";
  padding?: "small" | "medium" | "large";
}

const widthClasses = {
  sm: "w-full sm:w-[300px]",
  md: "w-full sm:w-[300px] md:w-[500px]",
  lg: "w-full sm:w-[300px] md:w-[500px] lg:w-[768px]",
  xl: "w-full sm:w-[300px] md:w-[500px] lg:w-[768px] xl:w-[1024px]",
};

const outerRadiusClasses = {
  normal: "rounded-lg",
  rounded: "rounded-xl",
  moreRounded: "rounded-[calc(var(--radius)+12px)]",
};

const paddingClasses = {
  small: "p-2",
  medium: "p-3",
  large: "p-4",
};

const innerRadiusClasses = {
  normal: "rounded-md",
  rounded: "rounded-lg",
  moreRounded: "rounded-xl",
};

export default function Pricing({
  plans,
  width = "lg",
  outerRadius = "rounded",
  padding = "medium",
}: PricingProps) {
  const [selectedPlan, setSelectedPlan] = useState("Basic");
  const [billingCycle, setBillingCycle] = useState<"Monthly" | "Yearly">("Monthly");

  const handlePlanSelect = (planName: string) => {
    setSelectedPlan(planName);
  };

  const handleCycleChange = (cycle: "Monthly" | "Yearly") => {
    setBillingCycle(cycle);
  };

  return (
    <div
      className={cn(
        "mx-auto border bg-card text-card-foreground shadow-sm",
        widthClasses[width],
        outerRadiusClasses[outerRadius],
        paddingClasses[padding],
      )}
    >
      <div className="mb-3 flex justify-center">
        <div className="relative flex h-11 w-3/4 rounded-full bg-muted p-1">
          <motion.div
            className="absolute h-9 w-[calc(50%-4px)] rounded-full bg-background shadow-sm"
            layoutId="cycleBackground"
            initial={billingCycle === "Monthly" ? { x: 0 } : { x: "100%" }}
            animate={billingCycle === "Monthly" ? { x: 0 } : { x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
          <div className="relative z-10 flex w-full">
            {["Monthly", "Yearly"].map((cycle) => (
              <motion.button
                key={cycle}
                className={cn(
                  "z-20 h-9 w-1/2 rounded-full px-4 text-sm font-medium transition-colors duration-200",
                  billingCycle === cycle ? "text-foreground" : "text-muted-foreground",
                )}
                onClick={(e) => {
                  e.stopPropagation();
                  handleCycleChange(cycle as "Monthly" | "Yearly");
                }}
                whileTap={{ scale: 0.95 }}
              >
                {cycle}
              </motion.button>
            ))}
          </div>
        </div>
      </div>

      {plans.map((plan) => (
        <motion.div
          key={plan.name}
          className={cn(
            "relative mb-3 cursor-pointer border-2 border-border p-4",
            innerRadiusClasses[outerRadius],
            selectedPlan === plan.name ? "bg-muted" : "bg-card",
          )}
          onClick={() => handlePlanSelect(plan.name)}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          layout
        >
          <AnimatePresence>
            {selectedPlan === plan.name && (
              <motion.div
                className={cn(
                  "absolute inset-0 border-4 border-primary",
                  innerRadiusClasses[outerRadius],
                )}
                layoutId="selectedPlanBorder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              />
            )}
          </AnimatePresence>
          <div className="relative z-10 flex items-center justify-between">
            <div>
              <span className="text-lg font-semibold leading-tight">{plan.name}</span>
              {plan.popular && (
                <span className="ml-2 rounded-md bg-yellow-300 px-2 py-1 text-[13px] font-medium text-yellow-950">
                  Popular
                </span>
              )}
            </div>
            <motion.div
              className={cn(
                "flex h-6 w-6 items-center justify-center rounded-full border-2",
                selectedPlan === plan.name ? "border-primary bg-primary" : "border-border",
              )}
              animate={{ scale: selectedPlan === plan.name ? 1 : 0.8 }}
            >
              {selectedPlan === plan.name && (
                <motion.div
                  className="h-3 w-3 rounded-full bg-primary-foreground"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                />
              )}
            </motion.div>
          </div>
          <div className="relative z-10 mt-2">
            <AnimatedPrice
              monthlyPrice={plan.monthlyPrice}
              yearlyPrice={plan.yearlyPrice}
              billingCycle={billingCycle}
            />
          </div>
        </motion.div>
      ))}

      <motion.button
        className={cn(
          "h-12 w-full bg-primary px-6 text-sm font-semibold text-primary-foreground",
          innerRadiusClasses[outerRadius],
        )}
        whileTap={{ scale: 0.95 }}
      >
        Get Started
      </motion.button>
    </div>
  );
}
interface AnimatedPriceProps {
  monthlyPrice: string;
  yearlyPrice: string;
  billingCycle: "Monthly" | "Yearly";
}

function AnimatedPrice({
  monthlyPrice,
  yearlyPrice,
  billingCycle,
}: AnimatedPriceProps): React.JSX.Element {
  const priceRef = useRef(monthlyPrice);
  const [displayPrice, setDisplayPrice] = useState<string | null>(null);
  const animationRef = useRef<number | null>(null);
  const price = displayPrice ?? priceRef.current;

  useEffect(() => {
    const targetPrice = billingCycle === "Monthly" ? monthlyPrice : yearlyPrice;
    const startValue = parseFloat(priceRef.current.replace(/[^0-9.-]+/g, ""));
    const endValue = parseFloat(targetPrice.replace(/[^0-9.-]+/g, ""));
    const duration = 50; // Animation duration in milliseconds
    const startTime = Date.now();

    const animatePrice = () => {
      const elapsedTime = Date.now() - startTime;
      const progress = Math.min(elapsedTime / duration, 1);
      const currentValue = startValue + (endValue - startValue) * progress;

      setDisplayPrice(`$${currentValue.toFixed(2)}`);
      priceRef.current = `$${currentValue.toFixed(2)}`;

      if (progress < 1) {
        animationRef.current = requestAnimationFrame(animatePrice);
      } else {
        priceRef.current = targetPrice;
        setDisplayPrice(targetPrice);
      }
    };

    animatePrice();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [billingCycle, monthlyPrice, yearlyPrice]);

  return (
    <div>
      <span className="text-[22px] font-semibold tabular-nums">{price}</span>
      <span className="text-[15px] text-muted-foreground">
        /{billingCycle.toLowerCase().slice(0, -2)}
      </span>
    </div>
  );
}
