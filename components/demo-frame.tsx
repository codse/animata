"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * A demo beside the library sidebar. Demos are full-bleed and scroll the window, so each one runs
 * in its own frame; the frame asks this page to navigate, so the sidebar and the URL follow it.
 */
export function DemoFrame({ src, title }: { src: string; title: string }) {
  const router = useRouter();
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const { type, href } = event.data ?? {};
      if (type !== "demo-navigate" || typeof href !== "string" || !href.startsWith("/")) return;
      router.push(href.replace(/^\/demo\//, "/demos/"));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [router]);
  return <iframe key={src} src={src} title={title} className="demo-frame" allow="fullscreen" />;
}
