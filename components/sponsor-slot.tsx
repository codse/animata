"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";

import CarbonAds from "@/components/ads";
import { trackEvent } from "@/lib/events";
import { withOutboundRef } from "@/lib/outbound-ref";
import { cn } from "@/lib/utils";

const STUDIO_URL = "https://codse.com";

function track(source: string) {
  trackEvent({ name: "sponsor_click", properties: { source, target: "studio" } });
}

/**
 * A halftone picture of what the studio builds: a browser window with a phone in front of it.
 * Every cell of the grid gets an amount of ink, and the ink sets the size of its dot.
 */
const DOT_STEP = 12;
const DOT_COLS = 22;
const DOT_ROWS = 14;

function inside(c: number, r: number, c0: number, r0: number, c1: number, r1: number) {
  return c >= c0 && c <= c1 && r >= r0 && r <= r1;
}

function edge(c: number, r: number, c0: number, r0: number, c1: number, r1: number) {
  return inside(c, r, c0, r0, c1, r1) && (c === c0 || c === c1 || r === r0 || r === r1);
}

function ink(c: number, r: number) {
  // The phone sits in front, with a one-cell gap around it.
  if (edge(c, r, 14, 4, 20, 13)) return 1;
  if (inside(c, r, 14, 4, 20, 13)) {
    if (inside(c, r, 15, 6, 19, 8)) return 0.6;
    if (inside(c, r, 15, 10, 19, 10) || inside(c, r, 15, 12, 17, 12)) return 0.42;
    return 0.1;
  }
  if (edge(c, r, 13, 3, 21, 14)) return 0;
  // The window behind it.
  if (edge(c, r, 1, 1, 17, 11)) return 0.9;
  if (inside(c, r, 1, 1, 17, 11)) {
    if (r === 2) return c <= 4 ? 0.75 : 0.32;
    if (inside(c, r, 3, 4, 10, 6)) return 0.62;
    if (inside(c, r, 3, 8, 6, 9) || inside(c, r, 8, 8, 11, 9)) return 0.4;
    return 0.1;
  }
  return 0;
}

const DOTS = Array.from({ length: DOT_COLS * DOT_ROWS }, (_, i) => {
  const c = i % DOT_COLS;
  const r = Math.floor(i / DOT_COLS);
  const distance = Math.hypot(c, r) / Math.hypot(DOT_COLS, DOT_ROWS);
  return {
    x: c * DOT_STEP + DOT_STEP / 2,
    y: r * DOT_STEP + DOT_STEP / 2,
    r: Math.max(0.7, ink(c, r) * 4.6),
    delay: distance * 2.8,
  };
});

function DotField() {
  return (
    <svg
      className="studio-ad-dots"
      viewBox={`0 0 ${DOT_COLS * DOT_STEP} ${DOT_ROWS * DOT_STEP}`}
      aria-hidden="true"
    >
      {DOTS.map((dot) => (
        <circle
          key={`${dot.x}-${dot.y}`}
          cx={dot.x}
          cy={dot.y}
          r={dot.r.toFixed(2)}
          style={{ animationDelay: `${dot.delay.toFixed(2)}s` }}
        />
      ))}
    </svg>
  );
}

/** Our own card for when no ad loads: the studio behind Animata. */
export function StudioAd({ source }: { source: string }) {
  return (
    <a
      className="house-ad studio-ad"
      href={withOutboundRef(STUDIO_URL)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track(source)}
    >
      <DotField />
      <p className="house-ad-kicker">codse studio</p>
      <div className="house-ad-copy">
        <p className="house-ad-title">Need the whole product built?</p>
        <p className="house-ad-body">
          Web and mobile apps, SaaS platforms and full-stack systems built to scale. We also review
          and fix AI-generated code.
        </p>
      </div>
      <span className="house-ad-star-button studio-ad-button">
        <span className="house-ad-star-label">Talk to codse</span>
      </span>
    </a>
  );
}

/** The studio, always under the ad, past a rule. */
function SponsorLinks({ source }: { source: string }) {
  return (
    <nav className="sponsor-links" aria-label="From the makers of Animata">
      <a
        className="sponsor-link"
        href={withOutboundRef(STUDIO_URL)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track(source)}
      >
        <Image
          src="/codse.webp"
          alt=""
          aria-hidden
          width={16}
          height={16}
          className="sponsor-link-icon"
        />
        <span className="sponsor-link-name">codse</span>
        <span className="sponsor-link-note">Web, mobile and SaaS builds</span>
        <ArrowUpRight className="sponsor-link-out" aria-hidden="true" />
      </a>
    </nav>
  );
}

/**
 * A sponsor slot: the Carbon ad, then the studio link under a rule. When no ad loads, a larger
 * studio card takes the ad's place and the link steps aside.
 */
export function SponsorSlot({
  source,
  format,
  className,
  children,
  links = true,
}: {
  source: string;
  format: "cover" | "classic";
  className?: string;
  children?: ReactNode;
  /** The studio link under the ad; off where the slot sits beside a title. */
  links?: boolean;
}) {
  return (
    <div className={cn("sponsor-slot", className)}>
      <div className={cn("sponsor-ad", format === "classic" && "workbench-sponsor")}>
        <CarbonAds format={format} fallback={<StudioAd source={`${source}_studio_ad`} />} />
      </div>
      {children}
      {links && <SponsorLinks source={source} />}
    </div>
  );
}
