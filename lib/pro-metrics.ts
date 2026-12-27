import { siteConfig } from "@/config/site";
import { trackEvent } from "@/lib/events";

/**
 * What the Pro numbers have to answer: which component makes people want Pro, which link or site
 * sent them, and whether the price holds. Each event names the
 * component and where the visit came from. Nothing here identifies a person.
 */

/** Read by the account app, so an account or a purchase keeps where it came from. */
const FROM_COOKIE = "animata_pro_from";
const FROM_SECONDS = 7 * 24 * 3600;

const CHANNEL_KEY = "animata-channel";
const CHANNEL_DAYS = 30;
const COMPONENT_KEY = "animata-pro-component";
const AD_KEY = "animata-pro-ad";
const AD_DAYS = 7;

export type Channel = { channel: string; campaign: string | null };

/** Lowercase, short and plain, so one source is one name in every report. */
const clean = (value: string | null) =>
  value
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .slice(0, 60) || null;

/** Where a visit came from: a tagged link, else the site that linked here. Null when neither. */
export function channelOf(address: string, referrer: string): Channel | null {
  const url = new URL(address);
  const tagged = clean(url.searchParams.get("utm_source") ?? url.searchParams.get("ref"));
  if (tagged) return { channel: tagged, campaign: clean(url.searchParams.get("utm_campaign")) };
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    const own = url.hostname.replace(/^www\./, "");
    // The account app and sign-in send people back here; neither is where they came from.
    if (host === own || host.endsWith(`.${own}`)) return null;
    return { channel: clean(host) ?? "direct", campaign: null };
  } catch {
    return null;
  }
}

/** Storage can be missing or full; the numbers then say "direct" rather than break the page. */
function read(storage: () => Storage, key: string): string | null {
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: string) {
  try {
    storage().setItem(key, value);
  } catch {}
}

let checked = false;

/**
 * Remembers the last place that sent this browser here. A direct visit never replaces it. Runs once
 * per load, on the first page, while the address still has the link's tags.
 */
export function rememberChannel() {
  if (checked) return;
  checked = true;
  const found = channelOf(window.location.href, document.referrer);
  if (found) write(() => localStorage, CHANNEL_KEY, JSON.stringify({ ...found, at: Date.now() }));
}

function savedChannel(): Channel {
  // A page can report before the provider around it has run.
  rememberChannel();
  try {
    const saved = JSON.parse(read(() => localStorage, CHANNEL_KEY) ?? "null") as
      | (Channel & { at: number })
      | null;
    if (saved && Date.now() - saved.at < CHANNEL_DAYS * 24 * 3600 * 1000)
      return { channel: saved.channel, campaign: saved.campaign };
  } catch {}
  return { channel: "direct", campaign: null };
}

/** Pro items have one name everywhere, the one they install by: `background-aurora`. */
const itemName = (sourceId: string) => sourceId.replace("/", "-");

/** The Pro component this visit looked at last. */
const lastComponent = () => read(() => sessionStorage, COMPONENT_KEY);

export function proComponentView(sourceId: string) {
  const component = itemName(sourceId);
  write(() => sessionStorage, COMPONENT_KEY, component);
  trackEvent({ name: "pro_component_view", properties: { component, ...savedChannel() } });
}

/** Remembers the Pro ad that was pressed, so a later purchase counts for its slot. */
export function proAdClick(placement: string) {
  write(() => localStorage, AD_KEY, JSON.stringify({ placement, at: Date.now() }));
}

function lastAd(): string | null {
  try {
    const saved = JSON.parse(read(() => localStorage, AD_KEY) ?? "null") as {
      placement: string;
      at: number;
    } | null;
    return saved && Date.now() - saved.at < AD_DAYS * 24 * 3600 * 1000 ? saved.placement : null;
  } catch {
    return null;
  }
}

export type ProOfferState = { price: string; open: boolean };

/** A press on the way to buying. `placement` is the button; the component is what led here. */
export function proBuyClick(placement: string, offer?: ProOfferState) {
  const from = { component: lastComponent(), ...savedChannel(), placement, ad: lastAd() };
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const site = new URL(siteConfig.url).hostname;
  const domain = window.location.hostname === site ? `; Domain=.${site}` : "";
  // biome-ignore lint/suspicious/noDocumentCookie: Cookie Store is missing in some browsers.
  document.cookie = `${FROM_COOKIE}=${encodeURIComponent(JSON.stringify(from))}; Path=/; Max-Age=${FROM_SECONDS}; SameSite=Lax${domain}${secure}`;
  trackEvent(
    {
      name: "pro_buy_click",
      properties: { ...from, price: offer?.price ?? null, checkout_open: offer?.open ?? null },
    },
    { leaving: true },
  );
}

/** A member copied a component's code. Only its name is sent, never the code. */
export function proSourceCopy(sourceId: string) {
  trackEvent({ name: "pro_source_copy", properties: { component: itemName(sourceId) } });
}
