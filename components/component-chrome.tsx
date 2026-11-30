"use client";

import { ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useEffect, useMemo } from "react";
import { ComponentPager } from "@/components/component-pager";
import { GitHubStarLink } from "@/components/github-star-link";
import { LibraryLink as Link } from "@/components/library-transitions";
import type { LibraryCollection } from "@/lib/component-taxonomy";

type ChromeItem = {
  title: string;
  href: string;
  category: string;
  categoryTitle: string;
  categoryHref: string;
  collectionTitle: string;
  collectionHref: string;
};

const ChromeContext = createContext<ChromeItem[]>([]);

/**
 * The top bar and pager of a component page live in the layout, outside the route frame, so they
 * stay mounted while pages change and only update their labels.
 */
export function ComponentChromeProvider({
  collections,
  children,
}: {
  collections: LibraryCollection[];
  children: ReactNode;
}) {
  // Sidebar order, so Back and Next walk the categories the way the sidebar lists them.
  const items = useMemo(
    () =>
      collections.flatMap((collection) =>
        collection.sections.flatMap((section) =>
          section.items.map((item) => ({
            title: item.title,
            href: item.href,
            category: section.slug,
            categoryTitle: section.title,
            categoryHref: section.href,
            collectionTitle: collection.title,
            collectionHref: collection.href,
          })),
        ),
      ),
    [collections],
  );
  return <ChromeContext value={items}>{children}</ChromeContext>;
}

/** Every published component in sidebar order, for chrome that lists or picks from them. */
export function useLibraryItems() {
  return use(ChromeContext);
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
      <ol className="workbench-crumbs">
        <li className="workbench-collection-crumb">
          <Link href={item.collectionHref}>{item.collectionTitle}</Link>
          <ChevronRight size={14} aria-hidden />
        </li>
        <li>
          <Link href={item.categoryHref}>{item.categoryTitle}</Link>
          <ChevronRight size={14} aria-hidden />
        </li>
        <li aria-current="page">{item.title}</li>
      </ol>
      <GitHubStarLink source="component-bar" className="workbench-github">
        GitHub
      </GitHubStarLink>
    </nav>
  );
}

export function ComponentPagerBar() {
  const { items, index, item } = useCurrent();
  const router = useRouter();
  const previousHref = item ? items[index - 1]?.href : undefined;
  const nextHref = item ? items[index + 1]?.href : undefined;
  // Back and Next are the likeliest next pages; fetch them now so paging is instant.
  useEffect(() => {
    for (const href of [nextHref, previousHref]) if (href) router.prefetch(href);
  }, [router, nextHref, previousHref]);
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
