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
} from "react";
import { galleryFilterActions } from "@/components/gallery-filters";

/**
 * Pointer navigation fades through: the current page content fades out while the next route
 * loads, the scroll reset happens unseen, and the next page fades in. Keyboard navigation stays
 * instant.
 */
let leavingTimer: ReturnType<typeof setTimeout> | undefined;
const BROWSE_PATH = /^\/(components\/?)?$/;
/** Matches the exit in library-transitions.css. */
const EXIT_MS = 100;

export function LibraryLink({ onNavigate, href, ...props }: ComponentProps<typeof NextLink>) {
  const router = useRouter();
  return (
    <NextLink
      {...props}
      href={href}
      onClick={(event) => {
        document.documentElement.dataset.libraryInput = event.detail > 0 ? "pointer" : "keyboard";
        props.onClick?.(event);
      }}
      onNavigate={(event) => {
        onNavigate?.(event);
        if (typeof href !== "string") return;
        const target = new URL(href, window.location.href);
        if (target.pathname === window.location.pathname) return;
        if (BROWSE_PATH.test(target.pathname)) galleryFilterActions.prime(target);
        const root = document.documentElement;
        root.dataset.libraryNavigated = "";
        if (
          root.dataset.libraryInput === "keyboard" ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        )
          return;
        // Swap pages on a blank frame: start the route once the current page has faded out.
        // Fetch the next page now, so the request overlaps the fade instead of following it.
        event.preventDefault();
        router.prefetch(href);
        root.dataset.libraryLeaving = "";
        clearTimeout(leavingTimer);
        leavingTimer = setTimeout(() => {
          // A different page always opens at the top; scroll={false} is for filters on one page.
          const options = { scroll: true };
          if (props.replace) router.replace(href, options);
          else router.push(href, options);
          // A navigation that never commits must not leave the page hidden.
          leavingTimer = setTimeout(() => delete root.dataset.libraryLeaving, 2000);
        }, EXIT_MS);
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
  return <RouteFrame key={pathname}>{children}</RouteFrame>;
}

function RouteFrame({ children }: { children: ReactNode }) {
  // Read once at mount. The first load (and hydration) never has the flag, so it renders still.
  // Keyboard navigation stays instant. Deciding here means a page already on screen never refades.
  const [enter] = useState(() => {
    if (typeof document === "undefined") return false;
    const { libraryNavigated, libraryInput } = document.documentElement.dataset;
    return libraryNavigated !== undefined && libraryInput !== "keyboard";
  });
  // The next page is in: end the exit before it paints.
  useLayoutEffect(() => {
    clearTimeout(leavingTimer);
    delete document.documentElement.dataset.libraryLeaving;
  }, []);
  return (
    // The page area is a size container named "page": content lays out by its own width, which
    // changes with the sidebar, not by the viewport.
    <div className="library-route @container/page min-w-0 flex-1" data-enter={enter || undefined}>
      {children}
    </div>
  );
}
