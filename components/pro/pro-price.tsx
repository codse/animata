"use client";

import { useRef } from "react";

import { useInView } from "@/hooks/use-in-view";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { siteMedia } from "@/lib/site-media";
import { ProLive } from "./pro-live";

/** The price as a heading, cut out of a Pro background that runs while it is on screen. */
export function ProPrice({ id, price, billing }: { id: string; price: string; billing: string }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const inView = useInView(heading);
  const reducedMotion = usePrefersReducedMotion();
  return (
    <h2 ref={heading} id={id} className="pro-price">
      {/* The words set the width; the picture on top, cut to the same shape, is what shows. */}
      <span className="pro-price-text">{price}</span>
      <span className="sr-only">, {billing}</span>
      <svg width="0" height="0" aria-hidden="true">
        <clipPath id="pro-price-cut">
          <text>{price}</text>
        </clipPath>
      </svg>
      <span className="pro-price-fill" aria-hidden="true">
        <img
          src={siteMedia("pro/stills/reeded-glass.webp")}
          alt=""
          width={720}
          height={576}
          loading="lazy"
          decoding="async"
        />
        <ProLive id="background/reeded-glass" on={inView && !reducedMotion} />
      </span>
    </h2>
  );
}
