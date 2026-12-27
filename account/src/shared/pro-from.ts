/**
 * What led someone to Pro. animata.design writes it to a cookie when a button to get Pro is
 * pressed (lib/pro-metrics.ts), and a checkout carries it to the purchase in its custom data.
 */

export type ProFrom = {
  /** The Pro component looked at last, by the name it installs by. */
  component: string | null;
  /** The site or tagged link that sent the visit. */
  channel: string | null;
  campaign: string | null;
  /** The button that was pressed. */
  placement: string | null;
  /** The Pro ad that was pressed in the days before, by its slot. */
  ad: string | null;
};

const COOKIE = "animata_pro_from";
const NAME = /^[a-z0-9._-]{1,80}$/;

/** Only short, plain names pass, because the browser can send anything. */
export function proFrom(value: unknown): ProFrom {
  const from = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const pick = (key: keyof ProFrom) => {
    const text = from[key];
    return typeof text === "string" && NAME.test(text) ? text : null;
  };
  return {
    component: pick("component"),
    channel: pick("channel"),
    campaign: pick("campaign"),
    placement: pick("placement"),
    ad: pick("ad"),
  };
}

export function readProFrom(cookies: string | null): ProFrom {
  const value = (cookies ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  try {
    return proFrom(value ? JSON.parse(decodeURIComponent(value)) : null);
  } catch {
    return proFrom(null);
  }
}
