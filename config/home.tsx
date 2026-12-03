import { getHomeStats } from "@/app/(main)/_landing/get-home-stats";
import HomePage from "@/app/(main)/_landing/home-page";
import { homePageMetadata } from "@/lib/metadata";

/** The home page at "/". A site built from this codebase changes this file. */
export const homeMetadata = homePageMetadata;

export function SiteHome() {
  return <HomePage stats={getHomeStats()} />;
}
