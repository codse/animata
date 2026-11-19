"use client";

import { usePathname } from "next/navigation";
import { createContext, type ReactNode, use, useMemo } from "react";
import { ComponentPager } from "@/components/component-pager";
import { GitHubStarLink } from "@/components/github-star-link";
import { LibraryLink as Link } from "@/components/library-transitions";
import type { ChromeItem } from "@/lib/component-chrome";

const ChromeContext = createContext<ChromeItem[]>([]);

/**
 * The top bar and pager of a component page live in the layout, outside the route frame, so they
 * stay mounted while pages change and only update their labels.
 */
export function ComponentChromeProvider({
  items,
  children,
}: {
  items: ChromeItem[];
  children: ReactNode;
}) {
  return <ChromeContext value={items}>{children}</ChromeContext>;
}

function useCurrent() {
  const items = use(ChromeContext);
  const pathname = usePathname().replace(/\/$/, "");
  return useMemo(() => {
    const index = items.findIndex((item) => item.href === pathname);
    return { items, index, item: items[index] };
  }, [items, pathname]);
}

export function ComponentTopBar() {
  const { item } = useCurrent();
  if (!item) return null;
  return (
    <nav className="workbench-breadcrumb" aria-label="Component breadcrumb">
      <div className="flex min-w-0 items-center gap-3">
        <Link href={item.collectionHref} className="workbench-collection-crumb">
          {item.collectionTitle}
        </Link>
        <span className="workbench-collection-crumb opacity-40">/</span>
        <Link href={item.categoryHref}>{item.categoryTitle}</Link>
        <span className="opacity-40">/</span>
        <span className="truncate text-foreground">{item.title}</span>
      </div>
      <GitHubStarLink source="component-bar" className="workbench-github">
        GitHub
      </GitHubStarLink>
    </nav>
  );
}

export function ComponentPagerBar() {
  const { items, index, item } = useCurrent();
  if (!item) return null;
  const pick = (entry?: ChromeItem) => entry && { title: entry.title, href: entry.href };
  return (
    <ComponentPager
      previous={pick(items[index - 1])}
      next={pick(items[index + 1])}
      items={items
        .filter((entry) => entry.category === item.category)
        .map((entry) => ({ title: entry.title, href: entry.href }))}
      currentHref={item.href}
    />
  );
}
