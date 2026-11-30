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

/** Called by every sign-up form once an address is in, or was already. */
export function markSubscribed() {
  write(local, SUBSCRIBED_KEY, new Date().toISOString());
}

export function isSubscribed() {
  return read(local, SUBSCRIBED_KEY) !== null;
}

/** Whether this browser has subscribed; false on the server and the first render. */
export function useSubscribed() {
  const [subscribed, setSubscribed] = useState(false);
  useEffect(() => setSubscribed(isSubscribed()), []);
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

/** The previous visit's day, once mounted; null on the server, the first render, and a first visit. */
export function usePreviousVisit() {
  const [day, setDay] = useState<string | null>(null);
  useEffect(() => setDay(previousVisit()), []);
  return day;
}

/** A component added after the previous visit's day is new to this visitor. */
export function isNewSince(date: string | undefined, previous: string | null) {
  return Boolean(previous && date && date > previous);
}
