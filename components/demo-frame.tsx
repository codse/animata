"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { findItem, itemHref, libraryDemoHref } from "@/app/demo/demos";

/** `/demos/<group>/<item>` or `/demo/<group>/<item>` to its demo. */
function demoAt(path: string) {
  const [, , group, item] = path.split("?")[0].split("/");
  return findItem(group ?? "", item ?? "");
}

/**
 * A demo beside the library sidebar. Demos are full-bleed and scroll the window, so each one runs
 * in its own frame. The frame moves between demos on its own and reports where it is; this page
 * mirrors that in its URL and title without reloading the frame, and moves the frame when the
 * sidebar picks another demo.
 */
export function DemoFrame() {
  const router = useRouter();
  const pathname = usePathname();
  const frame = useRef<HTMLIFrameElement>(null);
  // The frame navigates itself; reloading it on every move would restart the demo.
  const [first] = useState(() => demoAt(pathname));
  const [src] = useState(() => (first ? `${itemHref(first.group, first.item)}?embed=1` : ""));
  const showing = useRef(src.split("?")[0]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const { type, href } = event.data ?? {};
      if (typeof href !== "string" || !href.startsWith("/")) return;
      if (type === "demo-navigate") router.push(href);
      if (type !== "demo-location") return;
      const found = demoAt(href);
      if (!found) return;
      showing.current = itemHref(found.group, found.item);
      const target = libraryDemoHref(found.group, found.item);
      if (window.location.pathname !== target) router.replace(target, { scroll: false });
      document.title = `${found.group.label} demo: ${found.item.label} | animata`;
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);

  useEffect(() => {
    const found = demoAt(pathname);
    if (!found) return;
    const wanted = itemHref(found.group, found.item);
    if (wanted === showing.current) return;
    showing.current = wanted;
    frame.current?.contentWindow?.location.replace(`${wanted}?embed=1`);
  }, [pathname]);

  if (!first) return null;
  return (
    <iframe
      ref={frame}
      src={src}
      title={`${first.group.label} demo`}
      className="demo-frame"
      allow="fullscreen"
    />
  );
}
