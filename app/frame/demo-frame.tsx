"use client";

import { useEffect, useState } from "react";

import { StoryRenderer } from "@/components/component-preview";

/** Renders the demo named by `?id=` centered in the viewport. Empty until the demo has loaded. */
export function DemoFrame() {
  // Read after mount: the page is static, so the query string only exists in the browser.
  const [id, setId] = useState<string | null>(null);
  useEffect(() => setId(new URLSearchParams(window.location.search).get("id")), []);

  if (!id) return null;
  return (
    <div id="root" className="flex min-h-svh w-full items-center justify-center">
      <div className="px-5 py-16">
        <StoryRenderer name={id} showOtherStories={false} canvasOnly />
      </div>
    </div>
  );
}
