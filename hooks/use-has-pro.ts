"use client";

import { useSyncExternalStore } from "react";
import { hasProHint, onProHintChange } from "@/lib/pro-account";

/**
 * Follows the hint while the page is open: the account app's answer can set it, and so can another
 * tab. The mark that hides the prerendered ads (`data-pro`) follows it too, so it never outlasts
 * the hint.
 */
function subscribe(notify: () => void) {
  const update = () => {
    document.documentElement.toggleAttribute("data-pro", hasProHint());
    notify();
  };
  update();
  const stop = onProHintChange(update);
  document.addEventListener("visibilitychange", update);
  return () => {
    stop();
    document.removeEventListener("visibilitychange", update);
  };
}

/** Whether this visitor has Pro; false on the server and the first render. */
export const useHasPro = () => useSyncExternalStore(subscribe, hasProHint, () => false);
