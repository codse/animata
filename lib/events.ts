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
    | "pro_component_view"
    | "pro_buy_click"
    | "pro_source_copy"
    | "demo_error"
    | "page_error";
  properties?: Record<string, string | number | boolean | null>;
};

/** `leaving` sends at once, for a press that takes the browser to another page. */
export function trackEvent(event: Event, { leaving = false } = {}): void {
  loadAnalytics()
    ?.then((posthog) =>
      posthog.capture(
        event.name,
        event.properties,
        leaving ? { send_instantly: true, transport: "sendBeacon" } : undefined,
      ),
    )
    .catch(() => {});
}
