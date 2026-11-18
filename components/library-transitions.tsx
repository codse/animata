"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
} from "react";
import { galleryFilterActions } from "@/components/gallery-filters";

type Navigate = (href: string, scroll?: boolean, animate?: boolean) => void;
const NavigationContext = createContext<Navigate | null>(null);

export function LibraryTransitions({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const active = useRef<ViewTransition | null>(null);
  const pending = useRef<{ path: string; finish: () => void } | null>(null);
  const generation = useRef(0);

  useLayoutEffect(() => {
    if (pending.current?.path === pathname) pending.current.finish();
  }, [pathname]);

  useEffect(
    () => () => {
      generation.current++;
      active.current?.skipTransition();
      pending.current?.finish();
    },
    [],
  );

  const navigate = useCallback<Navigate>(
    (href, scroll, animate = true) => {
      const target = new URL(href, window.location.href);
      const push = () => router.push(href, { scroll });
      const current = ++generation.current;
      active.current?.skipTransition();
      pending.current?.finish();
      if (
        !animate ||
        !document.startViewTransition ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        target.pathname === pathname
      ) {
        active.current = null;
        delete document.documentElement.dataset.libraryTransition;
        push();
        return;
      }
      document.documentElement.dataset.libraryDirection =
        target.pathname.split("/").length < pathname.split("/").length ? "back" : "forward";
      document.documentElement.dataset.libraryTransition = "pending";
      const transition = document.startViewTransition(() => {
        if (current !== generation.current) return;
        return new Promise<void>((resolve) => {
          // Slow routes must never hold the old snapshot indefinitely.
          const timer = window.setTimeout(() => {
            transition.skipTransition();
            finish();
          }, 150);
          function finish() {
            window.clearTimeout(timer);
            if (pending.current?.finish === finish) pending.current = null;
            resolve();
          }
          pending.current = { path: target.pathname, finish };
          push();
        });
      });
      active.current = transition;
      void transition.ready
        .then(() => {
          if (active.current === transition)
            document.documentElement.dataset.libraryTransition = "animating";
        })
        .catch(() => {});
      void transition.finished
        .catch(() => {})
        .finally(() => {
          if (active.current === transition) {
            active.current = null;
            delete document.documentElement.dataset.libraryTransition;
          }
        });
    },
    [pathname, router],
  );

  return <NavigationContext.Provider value={navigate}>{children}</NavigationContext.Provider>;
}

export function LibraryLink({
  onNavigate,
  onClick,
  href,
  scroll,
  ...props
}: ComponentProps<typeof NextLink>) {
  const navigate = useContext(NavigationContext);
  const pointerActivation = useRef(false);
  return (
    <NextLink
      {...props}
      href={href}
      scroll={scroll}
      onClick={(event) => {
        pointerActivation.current = event.detail > 0;
        document.documentElement.dataset.libraryInput = pointerActivation.current
          ? "pointer"
          : "keyboard";
        onClick?.(event);
      }}
      onNavigate={(event) => {
        let cancelled = false;
        onNavigate?.({
          preventDefault: () => {
            cancelled = true;
            event.preventDefault();
          },
        });
        if (cancelled) return;
        if (!navigate || typeof href !== "string" || !href.startsWith("/") || href.startsWith("//"))
          return;
        event.preventDefault();
        navigate(href, scroll, pointerActivation.current);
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
    return () => observer.disconnect();
  }, [selection]);
  return ref;
}

/** Pointer navigation owns snapshots; history and keyboard navigation remain immediate. */
export function LibraryRoute({ children }: { children: ReactNode }) {
  return <div className="library-route min-w-0 flex-1">{children}</div>;
}
