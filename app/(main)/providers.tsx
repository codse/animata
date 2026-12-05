"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { resetSponsorMetrics } from "@/hooks/use-sponsor-metrics";
import { loadAnalytics } from "@/lib/analytics";

/** Analytics start once the page is idle, so they never compete with the first paint. */
export function CSPostHogProvider({ children }: { children: React.ReactNode }) {
  // Each page counts its sponsor slots afresh.
  const pathname = usePathname();
  useEffect(() => resetSponsorMetrics(pathname), [pathname]);

  useEffect(() => {
    const start = () => void loadAnalytics()?.catch(() => {});
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 2000);
    return () => clearTimeout(id);
  }, []);
  return children;
}
