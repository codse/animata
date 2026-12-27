"use client";

import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

import { LibraryLink } from "@/components/library-transitions";
import type { LatestComponent } from "@/lib/latest-components";
import { isNewSince, useNewSince } from "@/lib/visitor";
import "./latest-components.css";

let latest: Promise<LatestComponent[]> | undefined;

/** Fetches the list once per visit. A failed load is not kept, so the next page tries again. */
function loadLatest() {
  latest ??= fetch("/latest.json")
    .then((response) => {
      if (!response.ok) throw new Error(`latest.json: ${response.status}`);
      return response.json() as Promise<LatestComponent[]>;
    })
    .catch((error: unknown) => {
      latest = undefined;
      throw error;
    });
  return latest;
}

/**
 * The three newest components, in the sponsor's place for people who have Pro. Those added since
 * their last visit are marked. The slot around it sets its layout.
 */
export function LatestComponents() {
  const [items, setItems] = useState<LatestComponent[]>([]);
  const pathname = usePathname();
  const since = useNewSince();
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === "dark" ? "dark" : "light";

  // biome-ignore lint/correctness/useExhaustiveDependencies: a list that failed to load tries again on the next page.
  useEffect(() => {
    let live = true;
    loadLatest()
      .then((loaded) => live && setItems(loaded))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [pathname]);

  const shown = items.filter((item) => item.href !== pathname).slice(0, 3);
  return (
    <section className="latest" aria-label="Latest components">
      {shown.length > 0 && (
        <>
          <p className="latest-heading" aria-hidden="true">
            Latest components
          </p>
          <ul className="latest-list">
            {shown.map((item) => (
              <li key={item.href}>
                <LibraryLink href={item.href} className="latest-item" prefetch={false}>
                  <span className="latest-picture">
                    {/* biome-ignore lint/performance/noImgElement: a remote still in a static export */}
                    <img src={item.picture[theme]} alt="" loading="lazy" decoding="async" />
                  </span>
                  <span className="latest-name">{item.title}</span>
                  {isNewSince(item.date, since) && (
                    <span className="latest-new" title="New since your last visit">
                      <span className="sr-only">, </span>New
                    </span>
                  )}
                </LibraryLink>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
