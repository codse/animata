"use client";

import { useEffect, useState } from "react";

/**
 * What this browser remembers about its visitor, kept in localStorage only: whether they
 * subscribed to release email, and when they last came by. Nothing here leaves the browser.
 */

const SUBSCRIBED_KEY = "animata-subscribed";
const LAST_VISIT_KEY = "animata-last-visit";
/** The previous visit, pinned for this session so labels hold still while someone browses. */
const PREVIOUS_VISIT_KEY = "animata-previous-visit";

function read(storage: () => Storage, key: string) {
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

const local = () => window.localStorage;
const session = () => window.sessionStorage;

const subscribers = new Set<() => void>();

/** Called by every sign-up form once an address is in, or was already. Mounted forms hear it. */
export function markSubscribed() {
  write(local, SUBSCRIBED_KEY, new Date().toISOString());
  for (const notify of subscribers) notify();
}

/** Same-page forms through markSubscribed; other tabs through the storage event. */
function onSubscribedChange(notify: () => void) {
  subscribers.add(notify);
  const fromOtherTab = (event: StorageEvent) => {
    if (event.key === SUBSCRIBED_KEY) notify();
  };
  window.addEventListener("storage", fromOtherTab);
  return () => {
    subscribers.delete(notify);
    window.removeEventListener("storage", fromOtherTab);
  };
}

export function isSubscribed() {
  return read(local, SUBSCRIBED_KEY) !== null;
}

/**
 * Whether this browser has subscribed, kept current while mounted; false on the server and the
 * first render. Plain state rather than an external store on purpose: the change lands in the
 * same batch as the submitting form's own answer, so that form never hides before showing it.
 */
export function useSubscribed() {
  const [subscribed, setSubscribed] = useState(false);
  useEffect(() => {
    const update = () => setSubscribed(isSubscribed());
    update();
    return onSubscribedChange(update);
  }, []);
  return subscribed;
}

/**
 * The day of the visit before this one (YYYY-MM-DD), or null for a first visit. The first call
 * in a session moves the stored visit into the session and stamps today, so every page in this
 * visit compares against the same day.
 */
function previousVisit() {
  const pinned = read(session, PREVIOUS_VISIT_KEY);
  if (pinned !== null) return pinned || null;
  const last = read(local, LAST_VISIT_KEY);
  // An empty string marks a first visit, so later pages in the session don't treat today's
  // stamp as the previous visit.
  write(session, PREVIOUS_VISIT_KEY, last ?? "");
  write(local, LAST_VISIT_KEY, new Date().toISOString().slice(0, 10));
  return last;
}

/** How far back New reaches when there is no visit to go by, or the last one was long ago. */
const NEW_WINDOW_DAYS = 30;

/**
 * The day after which a component counts as new to this visitor: their previous visit, but never
 * more than 30 days back. A first visit has no previous one, so it gets the last 30 days; someone
 * back after months sees the last month, not half the library.
 */
function newSince() {
  const floor = new Date(Date.now() - NEW_WINDOW_DAYS * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const previous = previousVisit();
  return previous && previous > floor ? previous : floor;
}

/** The New cutoff day, once mounted; null on the server and the first render, so nothing is marked. */
export function useNewSince() {
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => setDay(newSince()), []);
  return day;
}

/** A component added after the cutoff day is new to this visitor. */
export function isNewSince(date: string | undefined, since: string | null) {
  return Boolean(since && date && date > since);
}
