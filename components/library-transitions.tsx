"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type ComponentProps,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { galleryFilterActions } from "@/components/gallery-filters";
import { publishedStoryLoaders } from "@/lib/generated/published-loaders";

/**
 * Navigation answers on the click: the sidebar selection and the top bar move to the next page at
 * once, and the current page stays put while the next one loads. Only a load slower than
 * LEAVING_DELAY dims it. The next page fades in when it commits. Keyboard navigation stays
 * instant.
 */
let leavingTimer: ReturnType<typeof setTimeout> | undefined;
let leavingDelay: ReturnType<typeof setTimeout> | undefined;
const LEAVING_DELAY = 120;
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

function endLeaving() {
  clearTimeout(leavingTimer);
  clearTimeout(leavingDelay);
  delete document.documentElement.dataset.libraryLeaving;
}

/** Fetch a page ahead, and on a component page its demo's code, so both show on the click. */
export function preloadPage(router: ReturnType<typeof useRouter>, href: string) {
  router.prefetch(href);
  const component = href.match(/^\/docs\/([^/?#]+\/[^/?#]+)$/)?.[1];
  if (component) publishedStoryLoaders[component]?.().catch(() => {});
}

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
        if (prevented || typeof href !== "string") return;
        const target = new URL(href, window.location.href);
        if (target.pathname === window.location.pathname) return;
        if (BROWSE_PATH.test(target.pathname)) galleryFilterActions.prime(target);
        setPendingPath(target.pathname);
        const root = document.documentElement;
        root.dataset.libraryNavigated = "";
        endLeaving();
        // A navigation that never commits must not leave the shell on the wrong page.
        leavingTimer = setTimeout(() => {
          setPendingPath(undefined);
          endLeaving();
        }, 4000);
        if (
          root.dataset.libraryInput === "keyboard" ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        // A page that arrives quickly replaces this one with no dimming in between.
        leavingDelay = setTimeout(() => {
          root.dataset.libraryLeaving = "";
        }, LEAVING_DELAY);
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

/** Keyed by path: each page mounts fresh, and only a page reached by a link plays the fade. */
export function LibraryRoute({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // Moving between demos keeps one frame, so the demo frame is never torn down and reloaded.
  const key = pathname.startsWith("/demos/") ? "/demos" : pathname;
  // The route committed (also between demos, which keep one frame): the shell follows it again.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Runs on each committed route.
  useLayoutEffect(() => {
    endLeaving();
    setPendingPath(undefined);
  }, [pathname]);
  return <RouteFrame key={key}>{children}</RouteFrame>;
}

function RouteFrame({ children }: { children: ReactNode }) {
  // Read once at mount. The first load (and hydration) never has the flag, so it renders still.
  // Keyboard navigation stays instant. Deciding here means a page already on screen never refades.
  const [enter] = useState(() => {
    if (typeof document === "undefined") return false;
    const { libraryNavigated, libraryInput } = document.documentElement.dataset;
    return libraryNavigated !== undefined && libraryInput !== "keyboard";
  });
  return (
    // The page area is a size container named "page": content lays out by its own width, which
    // changes with the sidebar, not by the viewport.
    <div className="library-route @container/page min-w-0 flex-1" data-enter={enter || undefined}>
      {children}
    </div>
  );
}
