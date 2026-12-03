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
