"use client";

import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useRef } from "react";

import CarbonAds from "@/components/ads";
import { trackEvent } from "@/lib/events";
import { withOutboundRef } from "@/lib/outbound-ref";
import { cn } from "@/lib/utils";

const STUDIO_URL = "https://codse.com";

function track(source: string) {
  trackEvent({ name: "sponsor_click", properties: { source, target: "studio" } });
}

/**
 * Halftone pictures of what the studio builds. Every cell of the grid gets an amount of ink, and
 * the ink sets the size of its dot. Each page shows one picture, so they change as people browse.
 */
const DOT_STEP = 12;
const DOT_COLS = 22;
const DOT_ROWS = 14;
const DOT_MIN = 0.7;
const DOT_MAX = 4.6;
const LENS_RADIUS = 40;

type Ink = (c: number, r: number) => number;

function inside(c: number, r: number, c0: number, r0: number, c1: number, r1: number) {
  return c >= c0 && c <= c1 && r >= r0 && r <= r1;
}

function edge(c: number, r: number, c0: number, r0: number, c1: number, r1: number) {
  return inside(c, r, c0, r0, c1, r1) && (c === c0 || c === c1 || r === r0 || r === r1);
}

/** A window's frame and title bar; undefined for cells its content decides. */
function windowFrame(c: number, r: number, c1: number, r1: number) {
  if (edge(c, r, 1, 1, c1, r1)) return 0.9;
  if (r === 2 && inside(c, r, 1, 1, c1, r1)) return c <= 4 ? 0.75 : 0.32;
  return undefined;
}

/** Web and mobile: a browser window with a phone in front of it. */
const apps: Ink = (c, r) => {
  if (edge(c, r, 14, 4, 20, 13)) return 1;
  if (inside(c, r, 14, 4, 20, 13)) {
    if (inside(c, r, 15, 6, 19, 8)) return 0.6;
    if (inside(c, r, 15, 10, 19, 10) || inside(c, r, 15, 12, 17, 12)) return 0.42;
    return 0.1;
  }
  if (edge(c, r, 13, 3, 21, 14)) return 0;
  const frame = windowFrame(c, r, 17, 11);
  if (frame !== undefined) return frame;
  if (!inside(c, r, 1, 1, 17, 11)) return 0;
  if (inside(c, r, 3, 4, 10, 6)) return 0.62;
  if (inside(c, r, 3, 8, 6, 9) || inside(c, r, 8, 8, 11, 9)) return 0.4;
  return 0.1;
};

/** A dashboard: a sidebar and a bar chart that climbs. */
const BARS = [3, 5, 4, 7, 5, 8, 6];
const dashboard: Ink = (c, r) => {
  const frame = windowFrame(c, r, 20, 12);
  if (frame !== undefined) return frame;
  if (!inside(c, r, 1, 1, 20, 12)) return 0;
  if (inside(c, r, 2, 4, 4, 11)) return r === 4 || r === 6 || r === 8 ? 0.5 : 0.2;
  if (r === 11 && c >= 6 && c <= 19) return 0.55;
  const bar = (c - 7) / 2;
  if (Number.isInteger(bar) && bar >= 0 && bar < BARS.length && r <= 10 && r > 10 - BARS[bar]) {
    return 0.85;
  }
  return 0.1;
};

/** A code review: lines of code, one marked, and a comment on it. */
const LINES: [number, number][] = [
  [4, 10],
  [5, 13],
  [5, 9],
  [6, 15],
  [4, 8],
  [5, 12],
  [6, 14],
  [4, 9],
];
const review: Ink = (c, r) => {
  if (edge(c, r, 12, 8, 20, 12)) return 1;
  if (inside(c, r, 12, 8, 20, 12)) {
    if ((r === 9 && c >= 13 && c <= 18) || (r === 10 && c >= 13 && c <= 16)) return 0.45;
    return 0.1;
  }
  if (edge(c, r, 11, 7, 21, 13)) return 0;
  const frame = windowFrame(c, r, 20, 12);
  if (frame !== undefined) return frame;
  if (!inside(c, r, 1, 1, 20, 12)) return 0;
  const line = LINES[r - 4];
  if (c === 2 && line) return 0.28;
  const marked = r === 6;
  if (line && c >= line[0] && c <= line[1]) return marked ? 0.8 : 0.45;
  return marked && c >= 3 ? 0.22 : 0.1;
};

function drawDots(ink: Ink) {
  return Array.from({ length: DOT_COLS * DOT_ROWS }, (_, i) => {
    const c = i % DOT_COLS;
    const r = Math.floor(i / DOT_COLS);
    return {
      x: c * DOT_STEP + DOT_STEP / 2,
      y: r * DOT_STEP + DOT_STEP / 2,
      r: Math.max(DOT_MIN, ink(c, r) * DOT_MAX),
      delay: (Math.hypot(c, r) / Math.hypot(DOT_COLS, DOT_ROWS)) * 2.8,
    };
  });
}

const PICTURES = [apps, dashboard, review].map(drawDots);

function pictureFor(path: string) {
  let hash = 0;
  for (const char of path) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return PICTURES[Math.abs(hash) % PICTURES.length];
}

/** The picture, with dots that swell under the pointer like a lens passing over it. */
function DotField() {
  const pathname = usePathname();
  const dots = pictureFor(pathname ?? "");
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const svg = svgRef.current;
    const card = svg?.parentElement;
    if (!svg || !card) return;
    const circles = Array.from(svg.querySelectorAll("circle"));
    let frame = 0;

    const move = (event: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = svg.getBoundingClientRect();
        const x = ((event.clientX - box.left) / box.width) * DOT_COLS * DOT_STEP;
        const y = ((event.clientY - box.top) / box.height) * DOT_ROWS * DOT_STEP;
        circles.forEach((circle, i) => {
          const dot = dots[i];
          const pull = Math.max(0, 1 - Math.hypot(dot.x - x, dot.y - y) / LENS_RADIUS);
          circle.style.r = pull > 0 ? `${dot.r + (DOT_MAX - dot.r) * pull}px` : "";
        });
      });
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      for (const circle of circles) circle.style.r = "";
    };

    card.addEventListener("pointermove", move);
    card.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      card.removeEventListener("pointermove", move);
      card.removeEventListener("pointerleave", leave);
    };
  }, [dots]);

  return (
    <svg
      ref={svgRef}
      className="studio-ad-dots"
      viewBox={`0 0 ${DOT_COLS * DOT_STEP} ${DOT_ROWS * DOT_STEP}`}
      aria-hidden="true"
    >
      {dots.map((dot) => (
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
