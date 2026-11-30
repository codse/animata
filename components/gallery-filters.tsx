"use client";

import { useSyncExternalStore } from "react";
import { resolveBrowseFilters } from "@/lib/component-taxonomy";

/**
 * Gallery filters live in the URL. This store reads them from `location.search` and writes
 * them with the History API, so changing a filter never asks the router for a new route, and
 * static pages need no Suspense boundary: the server snapshot is the unfiltered gallery.
 */
export type GalleryFilters = {
  collection: string;
  section: string;
  sort: string;
};

const KEYS = ["collection", "section", "sort"] as const;
const DEFAULTS: GalleryFilters = { collection: "", section: "", sort: "featured" };
const listeners = new Set<() => void>();
let snapshot = { search: "", filters: DEFAULTS };
/** Filters of a browse link whose route has not committed yet. */
let primed: string | null = null;

function normalize(pathname: string) {
  return pathname.replace(/\/$/, "") || "/";
}

function parse(search: string): GalleryFilters {
  const params = new URLSearchParams(search);
  // Links saved before a category moved still open the right group and category.
  const { collection, section } = resolveBrowseFilters(
    params.get("collection") ?? DEFAULTS.collection,
    params.get("section") ?? DEFAULTS.section,
  );
  return { collection, section, sort: params.get("sort") ?? DEFAULTS.sort };
}

function read() {
  // Next renders the next page before it updates the address bar; read the link's filters then.
  if (primed !== null) {
    if (normalize(window.location.pathname) !== primed) return snapshot.filters;
    primed = null;
  }
  const { search } = window.location;
  // Same search string, same object: subscribers only re-render when a filter changes.
  if (search !== snapshot.search) snapshot = { search, filters: parse(search) };
  return snapshot.filters;
}

function notify() {
  for (const listener of listeners) listener();
}

/** Back and Forward restore a URL; a browse link that never committed no longer applies. */
function restore() {
  primed = null;
  notify();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) window.addEventListener("popstate", restore);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("popstate", restore);
  };
}

function write(
  next: Partial<Record<keyof GalleryFilters, string | null>>,
  mode: "push" | "replace",
) {
  const url = new URL(window.location.href);
  for (const key of KEYS) {
    if (!(key in next)) continue;
    const value = next[key];
    if (value && value !== DEFAULTS[key]) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
  }
  if (url.search === window.location.search) return;
  window.history[mode === "push" ? "pushState" : "replaceState"](window.history.state, "", url);
  notify();
}

export const galleryFilterActions = {
  /** A link to another browse page: its filters apply from the first render of that page. */
  prime(target: URL) {
    primed = normalize(target.pathname);
    snapshot = { search: target.search, filters: parse(target.search) };
  },
  /** Apply the filters encoded in a browse URL as a new history entry. */
  browse(target: URL) {
    write(Object.fromEntries(KEYS.map((key) => [key, target.searchParams.get(key)])), "push");
  },
  /** Refine the current view (search, sort) without adding history entries. */
  update(next: Partial<Record<keyof GalleryFilters, string | null>>) {
    write(next, "replace");
  },
};

/** The filters in the address bar right now (the same object the hook returns once in sync). */
export function readGalleryFilters() {
  return read();
}

export function useGalleryFilters() {
  return useSyncExternalStore(subscribe, read, () => DEFAULTS);
}
