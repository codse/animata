"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

import { LatestComponents } from "@/components/latest-components";
import { useHasPro } from "@/hooks/use-has-pro";
import { type FallbackReason, useSponsorMetrics } from "@/hooks/use-sponsor-metrics";
import { hasProHint } from "@/lib/pro-account";

/** Carbon serves the live site only; local hosts get a placeholder instead. */
function isLocalHost() {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host.startsWith("100.");
}

const noSubscription = () => () => {};

/** How long to wait for an ad before showing the fallback. */
const AD_TIMEOUT = 4000;

/** How long the new ad takes to fade in over the one it replaces. */
const HANDOVER = 200;

/** Every ad in a unit: Carbon names the first `carbonads` and later ones `carbonads_1` and up. */
const ADS = ":scope > [id^='carbonads']";

type CarbonGlobal = { reload?: () => void; refresh?: () => void };

/**
 * The Carbon unit: its script and the ads it places. It is made once and moves from page to
 * page, into whichever slot is showing, so the network's script loads once per visit. On a new
 * page Carbon is asked for a new ad, and the slot keeps the last one until it arrives.
 */
let unit: { element: HTMLDivElement; format: string; path: string } | undefined;

function makeUnit(format: string) {
  const element = document.createElement("div");
  element.className = "carbon-unit";
  const script = document.createElement("script");
  script.src = `//cdn.carbonads.com/carbon.js?serve=CW7ITK77&placement=animatadesign&format=${format}`;
  script.id = "_carbonads_js";
  script.async = true;
  // A script that fails to load is dropped for good, whichever slot holds it then, so the next
  // page loads it again.
  script.addEventListener("error", () => {
    if (unit?.element === element && !element.querySelector(ADS)) unit = undefined;
  });
  element.appendChild(script);
  return { element };
}

/**
 * Asks Carbon for a new ad in the unit. `reload` keeps the ad on screen until the new one is
 * placed; `refresh` removes it first, so it is only the fallback for a script without `reload`.
 */
function requestNewAd(element: HTMLElement) {
  for (const ad of element.querySelectorAll<HTMLElement>(ADS)) ad.dataset.previous = "";
  const carbon = (window as { _carbonads?: CarbonGlobal })._carbonads;
  if (typeof carbon?.reload === "function") carbon.reload();
  else carbon?.refresh?.();
}

type CarbonProps = {
  /** Where the slot sits, such as `home` or `component_rail`. Sponsor reports group by it. */
  placement: string;
  fallback?: ReactNode;
  /** Cover sizes itself to the slot; classic is an image beside its copy, styled by the site. */
  format?: "cover" | "classic";
};

/** The sponsor's slot: a Carbon ad, or the latest components for people who have Pro. */
export default function CarbonAds(props: CarbonProps) {
  return useHasPro() ? <LatestComponents /> : <CarbonSlot {...props} />;
}

/**
 * A Carbon ad. With a `fallback`, the slot is never empty: when the script fails to load (blocked
 * or offline) or no ad arrives in time, the fallback takes its place.
 */
function CarbonSlot({ placement, fallback, format = "cover" }: CarbonProps) {
  // The host never changes, so there is nothing to subscribe to; the server renders no ad.
  const local = useSyncExternalStore(noSubscription, isLocalHost, () => false);
  const container = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState<FallbackReason>();
  const [filled, setFilled] = useState(false);
  const hasFallback = fallback !== undefined;
  // A slot that stays on screen across pages, such as the component rail, still asks for a new ad
  // on each page: the effect below runs again when the path changes.
  const pathname = usePathname();
  // A new page starts the slot afresh. A slot whose ad timed out tries the network again; a
  // blocked script stays blocked for the visit, so that slot keeps its fallback.
  const [slotPath, setSlotPath] = useState(pathname);
  if (slotPath !== pathname) {
    setSlotPath(pathname);
    if (failed === "timeout") setFailed(undefined);
    setFilled(false);
  }
  useSponsorMetrics(
    marker,
    { placement, format, path: pathname },
    failed && fallback ? "house" : filled ? "carbon" : "pending",
    failed,
  );

  // Before paint, move the unit into this slot, so the last page's ad shows from the first frame.
  useLayoutEffect(() => {
    // The page arrives with this slot in it, so for people who have Pro it is here for a moment.
    if (isLocalHost() || hasProHint()) return;
    const slot = container.current;
    if (!slot) return;
    // Another slot on screen holds the unit; Carbon serves one ad per page, so this one waits.
    if (unit?.element.isConnected) return;

    // The router's path, which changes as a navigation starts, before the address bar does.
    const path = pathname;
    let element: HTMLDivElement;
    if (unit && unit.format === format) {
      element = unit.element;
      slot.appendChild(element);
      if (unit.path !== path) {
        unit.path = path;
        requestNewAd(element);
      }
      // The ad kept from the last page is a live Carbon ad, so the slot reports it until the new
      // one replaces it.
      if (element.querySelector(ADS)) setFilled(true);
    } else {
      // A slot of another format needs its own script; the old unit and its ad are dropped.
      unit?.element.remove();
      ({ element } = makeUnit(format));
      unit = { element, format, path };
      slot.appendChild(element);
    }
    const shown = () => element.querySelector(`${ADS}:not([data-previous])`) ?? null;

    let timer = 0;
    const fail = (reason: FallbackReason) => {
      window.clearTimeout(timer);
      // A blocked or empty first load leaves nothing worth keeping for the next page.
      if (unit?.element === element && !element.querySelector(ADS)) unit = undefined;
      setFailed((current) => current ?? reason);
    };
    // Without a new ad in time, the last page's ad stays if there is one, else the fallback shows.
    if (hasFallback)
      timer = window.setTimeout(() => {
        if (shown()) return;
        if (element.querySelector(ADS)) setFilled(true);
        else fail("timeout");
      }, AD_TIMEOUT);
    // This slot shows its fallback if the script fails while it is on screen, including a
    // script still loading from the last page.
    const script = element.querySelector("script");
    const onError = () => {
      if (hasFallback) fail("blocked");
    };
    script?.addEventListener("error", onError);

    // When a new ad lands, it fades in over the last one, which then leaves. The new one takes
    // the id the site's styles and the sponsor metrics look for.
    const settle = () => {
      const ads = [...element.querySelectorAll<HTMLElement>(ADS)];
      const fresh = ads.filter((ad) => !("previous" in ad.dataset));
      if (!fresh.length) return;
      const [newest, ...extra] = fresh;
      for (const ad of extra) ad.remove();
      for (const ad of ads) {
        if (!("previous" in ad.dataset) || ad.dataset.previous === "leaving") continue;
        ad.dataset.previous = "leaving";
        ad.inert = true;
        window.setTimeout(() => ad.remove(), HANDOVER);
      }
      newest.id = "carbonads";
      setFilled(true);
    };
    settle();
    const observer = new MutationObserver(settle);
    observer.observe(element, { childList: true });

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      script?.removeEventListener("error", onError);
      // The unit leaves with the slot and waits, ad and all, for the next page's slot.
      element.remove();
    };
  }, [hasFallback, format, pathname]);

  // A hidden marker beside the slot's content lets the metrics find the slot, whichever shows.
  const slotMarker = <span ref={marker} hidden />;

  if (failed && fallback) {
    return (
      <>
        {fallback}
        {slotMarker}
      </>
    );
  }

  return (
    <>
      <div ref={container} id="carbon-container" className="min-h-40 mt-2">
        {/* Slots hide until #carbonads exists, so the placeholder takes its id to show the slot
          locally, where no ad ever loads. */}
        {local && (
          <div id="carbonads" className="ad-placeholder" aria-hidden="true">
            <span>Ad slot</span>
            <small>Carbon ads load on the live site</small>
          </div>
        )}
      </div>
      {slotMarker}
    </>
  );
}
