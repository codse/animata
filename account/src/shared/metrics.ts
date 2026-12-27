/**
 * Business events, sent to the analytics service by the Workers themselves, so no analytics script
 * runs on the account pages. Each event is on its own: it carries no name, email, account id or
 * token, and nothing that links two events to one person.
 */
import type { Env } from "./env.ts";

export type MetricEvent =
  | "account_created"
  | "checkout_started"
  | "pro_purchased"
  | "pro_refunded"
  | "pro_installed";

export type Track = (
  event: MetricEvent,
  properties?: Record<string, string | number | boolean | null>,
) => void;

type MetricsEnv = Pick<Env, "POSTHOG_KEY" | "POSTHOG_HOST" | "PADDLE_ENV">;

/**
 * Sends events after the response, and never lets a failed one reach the visitor. Without
 * POSTHOG_KEY nothing is sent.
 */
export function tracker(env: MetricsEnv, ctx?: Pick<ExecutionContext, "waitUntil">): Track {
  return (event, properties = {}) => {
    if (!env.POSTHOG_KEY) return;
    const sent = fetch(`${env.POSTHOG_HOST || "https://us.i.posthog.com"}/i/v0/e/`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        api_key: env.POSTHOG_KEY,
        event,
        distinct_id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        properties: {
          ...properties,
          payments: env.PADDLE_ENV ?? null,
          $process_person_profile: false,
          // The address is this Worker's, not the visitor's.
          $geoip_disable: true,
        },
      }),
      signal: AbortSignal.timeout(5000),
    })
      .then((response) => {
        if (!response.ok) console.warn(`metric ${event} refused with ${response.status}`);
      })
      .catch((error) => console.warn(`metric ${event} not sent`, error));
    ctx?.waitUntil(sent);
  };
}
