"use client";

import { useRef } from "react";

import { useInView } from "@/hooks/use-in-view";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { LAUNCH_DAYS, type ProLaunch } from "@/lib/pro-launch";
import { siteMedia } from "@/lib/site-media";
import { ProLive } from "./pro-live";

/** The gap between two days, as a share of the bar. */
const GAP = 0.0065;
const STRIP = (1 - GAP * (LAUNCH_DAYS - 1)) / LAUNCH_DAYS;
const days = Array.from({ length: LAUNCH_DAYS }, (_, day) => day * (STRIP + GAP));

/**
 * The launch price and the one after it, over a bar with a strip for each day at the launch price.
 * Days left show a Pro background, which runs while the bar is on screen. Days gone are empty.
 */
export function ProLaunchPrice({
  id,
  launch,
  price,
  regularPrice,
  saving,
}: {
  id: string;
  launch: Exclude<ProLaunch, { phase: "after" }>;
  price: string;
  regularPrice: string;
  saving: string;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const inView = useInView(bar);
  const reducedMotion = usePrefersReducedMotion();
  const { daysLeft } = launch;
  const gone = (LAUNCH_DAYS - daysLeft) * (STRIP + GAP);
  const left = `${daysLeft} ${daysLeft === 1 ? "day" : "days"}`;
  return (
    <div>
      <h2 id={id} className="pro-launch-prices">
        <span className="sr-only">
          {price} for the first {LAUNCH_DAYS} days, then {regularPrice}
        </span>
        <span aria-hidden="true">{price}</span>
        <span aria-hidden="true">{regularPrice}</span>
      </h2>
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <clipPath id="pro-launch-days" clipPathUnits="objectBoundingBox">
          {days.map((x) => (
            <rect key={x} x={x} width={STRIP} height="1" rx="0.0035" ry="0.045" />
          ))}
        </clipPath>
      </svg>
      <div ref={bar} className="pro-launch-bar" aria-hidden="true">
        <div style={{ left: `${gone * 100}%` }}>
          <img
            src={siteMedia("pro/stills/reeded-glass.webp")}
            alt=""
            width={720}
            height={576}
            loading="lazy"
            decoding="async"
          />
          <ProLive id="background/reeded-glass" on={inView && !reducedMotion} />
        </div>
      </div>
      <p className="pro-launch-days">
        <span>
          <strong>
            {launch.phase === "soon" ? `${left} at ${price}` : `${left} left at ${price}`}
          </strong>
          <span className="pro-launch-saving">, save {saving}</span>
        </span>
        <span>
          {launch.phase === "soon"
            ? `Then ${regularPrice}`
            : `${regularPrice} from ${launch.nextDay}`}
        </span>
      </p>
    </div>
  );
}
