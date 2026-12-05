"use client";

import { type ReactNode, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { type FallbackReason, useSponsorMetrics } from "@/hooks/use-sponsor-metrics";

/** Carbon serves the live site only; local hosts get a placeholder instead. */
function isLocalHost() {
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1" || host.startsWith("100.");
}

const noSubscription = () => () => {};

/** How long to wait for an ad before showing the fallback. */
const AD_TIMEOUT = 4000;

/**
 * A Carbon ad. With a `fallback`, the slot is never empty: when the script fails to load (blocked
 * or offline) or no ad arrives in time, the fallback takes its place.
 */
export default function CarbonAds({
  placement,
  fallback,
  format = "cover",
}: {
  /** Where the slot sits, such as `home` or `component_rail`. Sponsor reports group by it. */
  placement: string;
  fallback?: ReactNode;
  /** Cover sizes itself to the slot; classic is an image beside its copy, styled by the site. */
  format?: "cover" | "classic";
}) {
  // The host never changes, so there is nothing to subscribe to; the server renders no ad.
  const local = useSyncExternalStore(noSubscription, isLocalHost, () => false);
  const container = useRef<HTMLDivElement>(null);
  const marker = useRef<HTMLSpanElement>(null);
  const [failed, setFailed] = useState<FallbackReason>();
  const [filled, setFilled] = useState(false);
  const hasFallback = fallback !== undefined;
  useSponsorMetrics(
    marker,
    { placement, format },
    failed && fallback ? "house" : filled ? "carbon" : "pending",
    failed,
  );

  useEffect(() => {
    if (isLocalHost()) return;
    const node = container.current;
    if (!node) return;

    const fail = () => {
      if (!node.querySelector("#carbonads")) setFailed((reason) => reason ?? "timeout");
    };
    const timer = hasFallback ? window.setTimeout(fail, AD_TIMEOUT) : 0;

    // Carbon places each ad it receives after whichever `#_carbonads_js` is on the page at that
    // moment. A script from the page just left keeps running after its tag is removed, so its ad
    // can land here next to this page's own. Keep the first ad in the slot and drop any later one.
    const dedupe = new MutationObserver(() => {
      const ads = node.querySelectorAll(":scope > [id^='carbonads']");
      for (let i = 1; i < ads.length; i++) ads[i].remove();
      if (ads.length) setFilled(true);
    });
    dedupe.observe(node, { childList: true });

    const script = document.createElement("script");
    script.src = `//cdn.carbonads.com/carbon.js?serve=CW7ITK77&placement=animatadesign&format=${format}`;
    script.id = "_carbonads_js";
    script.async = true;
    if (hasFallback)
      script.addEventListener("error", () => {
        window.clearTimeout(timer);
        setFailed((reason) => reason ?? "blocked");
      });
    if (!document.getElementById("_carbonads_js")) node.appendChild(script);

    return () => {
      window.clearTimeout(timer);
      dedupe.disconnect();
      document.getElementById("_carbonads_js")?.remove();
    };
  }, [hasFallback, format]);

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
