import { useSyncExternalStore } from "react";

/**
 * The desktop sidebar is open or collapsed to a rail. The state lives on <html data-sidebar> so
 * CSS lays the page out before React runs; the boot script in app/layout.tsx restores it from
 * this storage key.
 */
const SIDEBAR_KEY = "animata:sidebar";
const EVENT = "animata:sidebar";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}
const getSnapshot = () => document.documentElement.dataset.sidebar === "collapsed";
const getServerSnapshot = () => false;

export function useSidebarCollapsed() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function toggleSidebar() {
  const collapsed = !getSnapshot();
  if (collapsed) document.documentElement.dataset.sidebar = "collapsed";
  else delete document.documentElement.dataset.sidebar;
  try {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "collapsed" : "open");
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}
