import { getHomeStats } from "@/app/(main)/_landing/get-home-stats";
import HomePage from "@/app/(main)/_landing/home-page";

/** The home page at "/". Its metadata is in `config/home-metadata.ts`. */
export function SiteHome() {
  return <HomePage stats={getHomeStats()} />;
}
