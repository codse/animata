import type { PostHog } from "posthog-js";

import { config } from "@/config";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
let client: Promise<PostHog> | undefined;

/** Loads and starts PostHog once, in production only. Nothing loads in development. */
export function loadAnalytics(): Promise<PostHog> | undefined {
  if (!config.isProduction || !key || typeof window === "undefined") return undefined;
  client ??= import("posthog-js").then(({ default: posthog }) => {
    posthog.init(key, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      person_profiles: "identified_only",
    });
    return posthog;
  });
  // A failed load is not cached, so a later event tries again.
  client.catch(() => {
    client = undefined;
  });
  return client;
}
