"use client";

import { type RefObject, useEffect } from "react";

import { trackEvent } from "@/lib/events";
import { proAdClick } from "@/lib/pro-metrics";

/** What a slot shows: the network's ad, our own card in its place, the Pro ad, or nothing yet. */
export type SponsorFill = "pending" | "carbon" | "house" | "pro";

/** Why a slot fell back to our own card. A script error almost always means an ad blocker. */
export type FallbackReason = "blocked" | "timeout";

/** A slot counts as seen once half of it stays on screen for a second. */
const VIEW_RATIO = 0.5;
const VIEW_TIME = 1000;

/** Links and buttons inside the slot that count as a click on what it shows. */
const CLICK_TARGETS = "#carbonads a, .house-ad a, .house-ad button[type='submit'], a.pro-ad";

/** `path` is the router's path, which can change before the address bar does. */
type SlotInfo = {
  placement: string;
  format: string;
  path: string;
  /** False while the ad is still hidden, which can't count as seen. */
  visible?: boolean;
};

/**
 * Fills and views already recorded, as `path|kind|placement`. A slot that unmounts and mounts
 * again on the same page, such as when a resize moves it, is not counted twice.
 */
const recorded = new Set<string>();

/** Forgets what was recorded on other pages, so coming back to one counts it again. */
export function resetSponsorMetrics(path: string) {
  for (const key of recorded) if (!key.startsWith(`${path}|`)) recorded.delete(key);
}

const pageKey = (path: string, kind: string, placement: string) => `${path}|${kind}|${placement}`;

/** Records `kind` for this placement on this page; false if it was already recorded. */
function firstOnPage(path: string, kind: string, placement: string) {
  const key = pageKey(path, kind, placement);
  if (recorded.has(key)) return false;
  recorded.add(key);
  return true;
}

/** Sends once the page is idle, so a slot that settles on load never delays the first paint. */
function trackWhenIdle(event: Parameters<typeof trackEvent>[0]) {
  if ("requestIdleCallback" in window) {
    window.requestIdleCallback(() => trackEvent(event), { timeout: 4000 });
  } else {
    setTimeout(() => trackEvent(event), 2000);
  }
}

/**
 * Records what a sponsor slot needs to report: whether it filled, whether it was seen, and clicks
 * on it. `marker` is any element directly inside the slot; the slot is its parent.
 */
export function useSponsorMetrics(
  marker: RefObject<HTMLElement | null>,
  { placement, format, path, visible = true }: SlotInfo,
  fill: SponsorFill,
  reason?: FallbackReason,
) {
  // Fill rate: how often the slot shows the network's ad, and why it didn't. A slot that stays on
  // screen across pages reports again for each page. The Pro ad has a slot of its own, always full.
  useEffect(() => {
    if (fill === "pending" || fill === "pro" || !firstOnPage(path, "fill", placement)) return;
    trackWhenIdle({
      name: "sponsor_slot_fill",
      properties: { placement, format, fill, reason: reason ?? null, path },
    });
  }, [fill, reason, placement, format, path]);

  // Viewable impressions: counted once per page, after the slot knows what it shows. The second
  // on screen restarts only when the slot drops below the bar or the tab is hidden.
  useEffect(() => {
    const slot = marker.current?.parentElement;
    if (!slot || !visible || fill === "pending") return;
    if (recorded.has(pageKey(path, "view", placement))) return;
    if (typeof IntersectionObserver === "undefined") return;

    let onScreen = false;
    let timer: number | undefined;
    const stop = () => {
      window.clearTimeout(timer);
      timer = undefined;
    };
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        onScreen = !!entry?.isIntersecting && entry.intersectionRatio >= VIEW_RATIO;
        update();
      },
      { threshold: [0, VIEW_RATIO, 1] },
    );
    const cleanup = () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
    function update() {
      if (!onScreen || document.visibilityState !== "visible") return stop();
      if (timer !== undefined) return;
      timer = window.setTimeout(() => {
        timer = undefined;
        cleanup();
        if (!firstOnPage(path, "view", placement)) return;
        trackEvent({ name: "sponsor_slot_view", properties: { placement, format, fill } });
      }, VIEW_TIME);
    }

    observer.observe(slot);
    document.addEventListener("visibilitychange", update);
    return cleanup;
  }, [marker, fill, placement, format, path, visible]);

  // Clicks, including middle clicks that open the ad in a new tab.
  useEffect(() => {
    const slot = marker.current?.parentElement;
    if (!slot || fill === "pending") return;

    const onClick = (event: MouseEvent) => {
      if (event.type === "auxclick" && event.button !== 1) return;
      const target = (event.target as Element | null)?.closest(CLICK_TARGETS);
      if (!target || !slot.contains(target)) return;
      // The network's own credit link is not a click on the sponsor.
      const link = target.closest(".carbon-poweredby") ? "network" : "sponsor";
      trackEvent({ name: "sponsor_ad_click", properties: { placement, format, fill, link } });
      if (fill === "pro") proAdClick(placement);
    };
    slot.addEventListener("click", onClick, true);
    slot.addEventListener("auxclick", onClick, true);
    return () => {
      slot.removeEventListener("click", onClick, true);
      slot.removeEventListener("auxclick", onClick, true);
    };
  }, [marker, fill, placement, format]);
}
