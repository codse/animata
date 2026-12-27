"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { resetSponsorMetrics } from "@/hooks/use-sponsor-metrics";
import { loadAnalytics } from "@/lib/analytics";
import { whenIdle } from "@/lib/idle";
import { rememberChannel } from "@/lib/pro-metrics";

/** Analytics start once the page is idle, so they never compete with the first paint. */
export function CSPostHogProvider({ children }: { children: React.ReactNode }) {
  // Each page counts its sponsor slots afresh.
  const pathname = usePathname();
  useEffect(() => resetSponsorMetrics(pathname), [pathname]);

  useEffect(rememberChannel, []);

  useEffect(() => {
    const start = () => void loadAnalytics()?.catch(() => {});
    return whenIdle(start, 4000, 2000);
  }, []);
  return children;
}
