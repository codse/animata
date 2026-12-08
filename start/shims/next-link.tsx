"use client";

import { useRouter } from "@tanstack/react-router";
import { type AnchorHTMLAttributes, forwardRef, type MouseEvent } from "react";

type Href = string | { pathname?: string; query?: Record<string, string>; hash?: string };

type NextLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  href: Href;
  prefetch?: boolean | null;
  replace?: boolean;
  scroll?: boolean;
  onNavigate?: (event: { preventDefault: () => void }) => void;
};

function toHref(href: Href) {
  if (typeof href === "string") return href;
  const query = href.query ? `?${new URLSearchParams(href.query)}` : "";
  return `${href.pathname ?? ""}${query}${href.hash ? `#${href.hash}` : ""}`;
}

/** next/link on the TanStack router: the same props, client-side navigation for local links. */
const Link = forwardRef<HTMLAnchorElement, NextLinkProps>(function Link(
  { href, prefetch, replace, scroll, onNavigate, onClick, target, ...props },
  ref,
) {
  const router = useRouter();
  const url = toHref(href);
  const local = url.startsWith("/") && !url.startsWith("//");
  const preload = () => {
    if (local) router.preloadRoute({ href: url } as never).catch(() => {});
  };

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      !local ||
      (target && target !== "_self") ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    // Start the page's data and code before anything re-renders for the click.
    preload();
    let prevented = false;
    onNavigate?.({
      preventDefault: () => {
        prevented = true;
      },
    });
    if (prevented) return;
    router.navigate({ href: url, replace, resetScroll: scroll !== false } as never);
  };

  return (
    <a
      ref={ref}
      href={url}
      target={target}
      {...props}
      onClick={handleClick}
      onPointerEnter={(event) => {
        if (prefetch !== false) preload();
        props.onPointerEnter?.(event);
      }}
      onFocus={(event) => {
        if (prefetch !== false) preload();
        props.onFocus?.(event);
      }}
      // A press comes 50 to 150 ms before the click it ends in: start loading then.
      onPointerDown={(event) => {
        if (prefetch !== false && event.button === 0) preload();
        props.onPointerDown?.(event);
      }}
      onTouchStart={(event) => {
        if (prefetch !== false) preload();
        props.onTouchStart?.(event);
      }}
    />
  );
});

export default Link;
