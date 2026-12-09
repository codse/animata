"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import { galleryFilterActions } from "@/components/gallery-filters";
import { useFirstInteraction } from "@/hooks/use-first-interaction";
import { componentCategories } from "@/lib/component-taxonomy";
import { preloadPage } from "@/lib/preload-page";

/**
 * Navigation answers on the click: the sidebar selection and the top bar move to the next page at
 * once, and the current page stays as it is, at full strength, until the next one replaces it.
 * Home has its own bar instead of the sidebar, so a move to or from home swaps the whole shell
 * with the page rather than ahead of it.
 */
const BROWSE_PATH = /^\/(components\/?)?$/;

/** The path being navigated to, from the click until the next page commits. */
let pendingPath: string | undefined;
const pendingListeners = new Set<() => void>();
function setPendingPath(path: string | undefined) {
  if (pendingPath === path) return;
  pendingPath = path;
  for (const listener of pendingListeners) listener();
}
function subscribePending(listener: () => void) {
  pendingListeners.add(listener);
  return () => pendingListeners.delete(listener);
}

/**
 * The page the shell should show as current: the link just clicked while it loads, else the
 * route on screen. The shell answers the click before the page content arrives.
 */
export function useShellPathname() {
  const pathname = usePathname();
  const pending = useSyncExternalStore(
    subscribePending,
    () => pendingPath,
    () => undefined,
  );
  return pending ?? pathname;
}

const normalizePath = (path: string) => path.replace(/\/$/, "") || "/";

/** The pages most links lead back to, loaded ahead once the page on screen is idle. */
const HUB_PATHS = ["/", "/components"];

/**
 * Pages are fetched on intent (pointer over, focus, touch) instead of whenever a link scrolls
 * into view, so a page full of links doesn't queue every page behind the one clicked. Pass
 * `prefetch` to opt back into Next's own prefetching.
 */
export function LibraryLink({
  onNavigate,
  href,
  prefetch,
  ...props
}: ComponentProps<typeof NextLink>) {
  const router = useRouter();
  const intent = () => {
    if (prefetch === undefined && typeof href === "string") preloadPage(router, href);
  };
  return (
    <NextLink
      {...props}
      href={href}
      prefetch={prefetch ?? false}
      onPointerEnter={(event) => {
        intent();
        props.onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        intent();
        props.onFocus?.(event);
      }}
      onTouchStart={(event) => {
        intent();
        props.onTouchStart?.(event);
      }}
      onClick={(event) => {
        document.documentElement.dataset.libraryInput = event.detail > 0 ? "pointer" : "keyboard";
        props.onClick?.(event);
      }}
      onNavigate={(event) => {
        let prevented = false;
        onNavigate?.({
          preventDefault: () => {
            prevented = true;
            event.preventDefault();
          },
        });
        if (prevented) {
          // Handled in place (a browse filter on the page on screen): the shell stays on this page.
          setPendingPath(undefined);
          return;
        }
        if (typeof href !== "string") return;
        const target = new URL(href, window.location.href);
        if (target.pathname === window.location.pathname) {
          // Back to the page on screen before another one arrived: the shell follows it.
          setPendingPath(undefined);
          return;
        }
        if (BROWSE_PATH.test(target.pathname)) galleryFilterActions.prime(target);
        const fromHome = normalizePath(window.location.pathname) === "/";
        const toHome = normalizePath(target.pathname) === "/";
        // The shell waits for the page when one of the two is home, so home's bar and the
        // sidebar never show over the other page's content. A failed load falls back to a full
        // page load, and back/forward commits a route, so either clears the pending path.
        setPendingPath(fromHome === toHome ? target.pathname : undefined);
      }}
    />
  );
}

/** Browse filters update URL state without requesting a new route or remounting its previews. */
export function LibraryBrowseLink({ href, onNavigate, ...props }: ComponentProps<typeof NextLink>) {
  const pathname = usePathname().replace(/\/$/, "") || "/";
  return (
    <LibraryLink
      {...props}
      href={href}
      onNavigate={(event) => {
        if (typeof href === "string") {
          const target = new URL(href, window.location.href);
          const targetPath = target.pathname.replace(/\/$/, "") || "/";
          if ((pathname === "/" || pathname === "/components") && targetPath === pathname) {
            event.preventDefault();
            galleryFilterActions.browse(target);
            return;
          }
        }
        onNavigate?.(event);
      }}
    />
  );
}

/** transitions.dev tab orchestration: snap on mount/resize, tween selection changes. */
export function useSlidingPill(selection: string | undefined) {
  const ref = useRef<HTMLDivElement>(null);
  const initialized = useRef(false);
  const previousBar = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const pointer = () => {
      bar.dataset.input = "pointer";
    };
    const keyboard = () => {
      bar.dataset.input = "keyboard";
    };
    bar.addEventListener("pointerdown", pointer, true);
    bar.addEventListener("keydown", keyboard, true);
    return () => {
      bar.removeEventListener("pointerdown", pointer, true);
      bar.removeEventListener("keydown", keyboard, true);
    };
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Remeasure after React commits the selected tab attributes.
  useLayoutEffect(() => {
    const bar = ref.current;
    const pill = bar?.querySelector<HTMLElement>(".t-tabs-pill");
    if (!bar || !pill) return;
    if (previousBar.current !== bar) initialized.current = false;
    previousBar.current = bar;
    function move(animate: boolean) {
      if (!bar || !pill) return;
      const tab = bar.querySelector<HTMLElement>(
        '[aria-selected="true"], [aria-current="page"], [aria-pressed="true"]',
      );
      pill.style.visibility = tab ? "visible" : "hidden";
      if (!tab) return;
      const previous = pill.style.transition;
      if (!animate) pill.style.transition = "none";
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
      if (!animate) {
        void pill.offsetWidth;
        pill.style.transition = previous;
      }
    }
    move(initialized.current && bar.dataset.input !== "keyboard");
    initialized.current = true;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      move(false);
    });
    observer.observe(bar);
    // Tabs change width without the bar resizing when a web font finishes loading.
    for (const tab of bar.querySelectorAll(".t-tab")) observer.observe(tab);
    let live = true;
    void document.fonts?.ready.then(() => {
      if (live) move(false);
    });
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [selection]);
  return ref;
}

const COMPONENT_PATH = new RegExp(
  `^/docs/(${Object.keys(componentCategories).join("|")})/[^/]+/?$`,
);
const isComponentPath = (pathname: string) => COMPONENT_PATH.test(pathname);

/**
 * Keyed by path: each page mounts fresh and replaces the last one in a single frame. Once the
 * reader engages and the page is idle, the hub pages load ahead (data and code), so moving to them doesn't wait on the
 * network.
 */
export function LibraryRoute({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const interacted = useFirstInteraction();
  useEffect(() => {
    if (!interacted) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    if (connection?.saveData) return;
    const idle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1));
    const cancel = window.cancelIdleCallback ?? clearTimeout;
    const handle = idle(() => {
      if (connection?.saveData) return;
      for (const path of HUB_PATHS) router.prefetch(path);
    });
    return () => cancel(handle);
  }, [interacted, router]);
  // Moving between demos keeps one frame, so the demo frame is never torn down and reloaded.
  // Component pages share one too: their frame and sponsor rail stay, and only the page inside
  // (keyed by component in ComponentWorkbench) is replaced.
  const key = pathname.startsWith("/demos/")
    ? "/demos"
    : isComponentPath(pathname)
      ? "/docs/component"
      : pathname;
  // The route committed (also between demos, which keep one frame): the shell follows it again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Runs on each committed route.
  useLayoutEffect(() => {
    setPendingPath(undefined);
  }, [pathname]);
  return (
    // The page area is a size container named "page": content lays out by its own width, which
    // changes with the sidebar, not by the viewport.
    <div key={key} className="library-route @container/page min-w-0 flex-1">
      {children}
    </div>
  );
}
