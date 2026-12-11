import { loadAnalytics } from "@/lib/analytics";

export type Event = {
  name:
    | "copy_npm_command"
    | "copy_touch_command"
    | "copy_usage_code"
    | "copy_source_code"
    | "newsletter_subscribe"
    | "github_star_click"
    | "sponsor_slot_fill"
    | "sponsor_slot_view"
    | "sponsor_ad_click"
    | "demo_error"
    | "page_error";
  properties?: Record<string, string | number | boolean | null>;
};

export function trackEvent(event: Event): void {
  loadAnalytics()
    ?.then((posthog) => posthog.capture(event.name, event.properties))
    .catch(() => {});
}
