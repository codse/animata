import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { trackEvent } from "@/lib/events";

const RELOAD_KEY = "animata:navigation-reload";

/**
 * When a page can't be shown in place (its code or data failed to load, for example because the
 * site was redeployed while the tab was open), load it from the server instead. The address
 * already points at the page. One attempt per address every 10 s, so a page that truly fails
 * shows the message below instead of reloading in a loop.
 */
export function NavigationFallback({ error }: ErrorComponentProps) {
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    const href = location.href;
    // Without storage there is no way to tell a second failure from the first, so no reload.
    let canReload = true;
    let afterReload = false;
    try {
      const last = JSON.parse(sessionStorage.getItem(RELOAD_KEY) ?? "null");
      afterReload = last?.href === href && Date.now() - last.at < 10_000;
      if (afterReload) canReload = false;
      else sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ href, at: Date.now() }));
    } catch {
      canReload = false;
    }
    if (!canReload) {
      // Reported only here, where no reload follows to cut the report short. A failure the
      // reload fixes (old code after a deploy) needs no report.
      const message = String(error instanceof Error ? error.message : error).slice(0, 200);
      trackEvent({
        name: "page_error",
        properties: { path: location.pathname, message, after_reload: afterReload },
      });
      console.error(error);
      setGaveUp(true);
      return;
    }
    location.reload();
  }, [error]);
  if (!gaveUp) return null;
  return (
    <main id="main-content" className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">This page didn't load</h1>
      <p className="mt-3 text-muted-foreground">Check your connection, then try again.</p>
      <button
        type="button"
        className="mt-6 rounded-md border px-4 py-2 text-sm font-medium"
        onClick={() => location.reload()}
      >
        Try again
      </button>
      {error instanceof Error && error.message && (
        <details className="mt-8 text-left text-xs text-muted-foreground">
          <summary className="cursor-pointer text-center">Details</summary>
          <pre className="mt-2 whitespace-pre-wrap break-words">
            {error.message}
            {"\n"}
            {error.stack}
          </pre>
        </details>
      )}
    </main>
  );
}

/**
 * Says the new page's title to screen readers after an in-place navigation, as a full page load
 * would. Focus stays where it was, so browsing the sidebar by keyboard is not interrupted.
 */
export function RouteAnnouncer() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  useEffect(
    () =>
      router.subscribe("onResolved", ({ fromLocation, toLocation }) => {
        if (!fromLocation || fromLocation.pathname === toLocation.pathname) return;
        // The title is written with the new page's head, a frame after the route resolves.
        requestAnimationFrame(() => {
          const title =
            document.title || document.querySelector("h1")?.textContent || toLocation.pathname;
          setMessage(title);
        });
      }),
    [router],
  );
  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      {message}
    </div>
  );
}
