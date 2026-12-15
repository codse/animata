import type { PostHog } from "posthog-js";

import { config } from "@/config";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
let client: Promise<PostHog> | undefined;

/** Loads and starts PostHog once, in production only. Nothing loads in development. */
export function loadAnalytics(): Promise<PostHog> | undefined {
  if (!config.isProduction || !key || typeof window === "undefined") return undefined;
  client ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(key, {
      // An unset host would send events to this site, where they are lost.
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
      person_profiles: "identified_only",
      // Page changes inside the app count as pageviews too, and leaving a page records time on it.
      capture_pageview: "history_change",
      capture_pageleave: true,
    });
    return posthog;
  });
  // A failed load is not cached, so a later event tries again.
  client.catch(() => {
    client = undefined;
  });
  return client;
}
