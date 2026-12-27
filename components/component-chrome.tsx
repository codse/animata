"use client";

import { ChevronRight } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { createContext, type ReactNode, use, useEffect, useMemo } from "react";
import { CollectionMenu } from "@/components/collection-menu";
import { ComponentPager } from "@/components/component-pager";
import { useGalleryFilters } from "@/components/gallery-filters";
import { GallerySort } from "@/components/gallery-sort";
import { GitHubStarLink } from "@/components/github-star-link";
import { LibraryLink as Link, useShellPathname } from "@/components/library-transitions";
import { siteConfig } from "@/config/site";
import { useFirstInteraction } from "@/hooks/use-first-interaction";
import type { LibraryCollection } from "@/lib/component-taxonomy";
import { whenIdle } from "@/lib/idle";
import { preloadPage } from "@/lib/preload-page";

/** A step in the top bar's trail; the last one is the page itself and is never a link. */
type Crumb = {
  title: string;
  href?: string;
  count?: number;
  /** A group's slug: this step opens the menu of groups instead of linking. */
  group?: string;
};

type ChromeItem = {
  title: string;
  href: string;
  category: string;
  categoryTitle: string;
  categoryHref: string;
  collectionTitle: string;
  collectionHref: string;
  pro?: true;
};

const ChromeContext = createContext<ChromeItem[]>([]);
const CollectionsContext = createContext<LibraryCollection[]>([]);
const TitlesContext = createContext<Record<string, string>>({});

/** Paths the top bar leaves alone: the home page has its own bar, demos run full screen. */
const BARE_PATHS = /^\/(demos(\/|$)|$)/;

/**
 * The top bar and the component pager live in the layout, outside the route frame, so they
 * stay mounted while pages change and only update their labels.
 */
export function ComponentChromeProvider({
  collections,
  titles,
  children,
}: {
  collections: LibraryCollection[];
  /** Page titles by path (docs, blog posts, standalone pages) for the top bar's trail. */
  titles: Record<string, string>;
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
            ...(item.pro ? { pro: true as const } : {}),
          })),
        ),
      ),
    [collections],
  );
  return (
    <ChromeContext value={items}>
      <CollectionsContext value={collections}>
        <TitlesContext value={titles}>{children}</TitlesContext>
      </CollectionsContext>
    </ChromeContext>
  );
}

/** Every published component in sidebar order, for chrome that lists or picks from them. */
export function useLibraryItems() {
  return use(ChromeContext);
}

function useCurrent() {
  const items = use(ChromeContext);
  // Follows the click: the trail and the pager move to the next page before it arrives.
  const pathname = useShellPathname().replace(/\/$/, "");
  return useMemo(() => {
    const index = items.findIndex((item) => item.href === pathname);
    return { items, index, item: items[index] };
  }, [items, pathname]);
}

/** The trail for any page: a component, a gallery, a doc, a blog post, or a standalone page. */
function useCrumbs(): { crumbs: Crumb[]; gallery?: boolean } {
  const { item, items } = useCurrent();
  const collections = use(CollectionsContext);
  const titles = use(TitlesContext);
  const pathname = useShellPathname().replace(/\/$/, "") || "/";
  const filters = useGalleryFilters();
  return useMemo(() => {
    // Groups and categories carry their counts wherever they appear in the trail.
    const groupCrumb = (group: LibraryCollection): Crumb => ({
      title: group.title,
      href: group.href,
      count: group.count,
      group: group.slug,
    });
    if (item) {
      const group = collections.find((entry) => entry.href === item.collectionHref);
      const section = group?.sections.find((entry) => entry.slug === item.category);
      return {
        crumbs: [
          group ? groupCrumb(group) : { title: item.collectionTitle, href: item.collectionHref },
          { title: item.categoryTitle, href: item.categoryHref, count: section?.count },
          { title: item.title },
        ],
      };
    }
    if (pathname === "/pro/all")
      return {
        crumbs: [
          { title: "Pro", href: "/pro" },
          { title: "All components", count: items.filter((entry) => entry.pro).length },
        ],
        gallery: true,
      };
    // A gallery puts its sort in the bar. /components lists every component, unless an older
    // link filters it with the query.
    const filtered =
      pathname === "/components"
        ? collections.find((group) => group.slug === filters.collection)
        : undefined;
    if (pathname === "/components" && !filtered)
      return {
        crumbs: [
          {
            title: "Components",
            count: collections.reduce((sum, group) => sum + group.count, 0),
          },
        ],
        gallery: true,
      };
    const collection =
      filtered ??
      collections.find((group) => pathname === group.href || pathname.startsWith(`${group.href}/`));
    if (collection) {
      const section = collection.sections.find((entry) =>
        filtered ? entry.slug === filters.section : entry.href === pathname,
      );
      return {
        crumbs: section
          ? [groupCrumb(collection), { title: section.title, count: section.count }]
          : [groupCrumb(collection)],
        gallery: true,
      };
    }
    // Docs and the blog: a root label, then each part of the path that is a page of its own.
    const [root, ...rest] = pathname.split("/").filter(Boolean);
    if (root === "docs" || root === "blog") {
      // The blog's root is a post of its own, so it links back there from deeper posts.
      const crumbs: Crumb[] = [
        root === "docs"
          ? { title: "Docs" }
          : { title: "Blog", href: rest.length ? "/blog" : undefined },
      ];
      // /blog is itself a post.
      if (!rest.length && titles[pathname]) crumbs.push({ title: titles[pathname] });
      rest.forEach((_, index) => {
        const href = `/${[root, ...rest.slice(0, index + 1)].join("/")}`;
        const title = titles[href];
        if (title) crumbs.push({ title, href: href === pathname ? undefined : href });
      });
      return { crumbs };
    }
    const title = titles[pathname];
    return { crumbs: title ? [{ title }] : [] };
  }, [item, items, collections, titles, pathname, filters]);
}

/** One bar on every page: where you are on the left; the page's sort, then GitHub, on the right. */
export function SiteTopBar() {
  const { crumbs, gallery } = useCrumbs();
  const collections = use(CollectionsContext);
  const { sort } = useGalleryFilters();
  const pathname = usePathname();
  if (BARE_PATHS.test(pathname)) return null;
  return (
    <nav className="workbench-breadcrumb" aria-label="Breadcrumb">
      <div className="workbench-bar-start">
        <ol className="workbench-crumbs">
          {crumbs.map((crumb, index) => {
            const last = index === crumbs.length - 1;
            return (
              <li
                key={crumb.href ?? crumb.title}
                aria-current={last ? "page" : undefined}
                // On phones the trail keeps only its last two steps.
                className={index < crumbs.length - 2 ? "workbench-collection-crumb" : undefined}
              >
                {crumb.group ? (
                  // The group step switches groups: Components, Effects, Sections.
                  <CollectionMenu
                    collections={collections}
                    current={crumb.group}
                    label={crumb.title}
                    count={crumb.count}
                    sort={sort}
                    className="workbench-crumb-menu"
                  />
                ) : (
                  <>
                    {last ? (
                      <span className="workbench-crumb-title">{crumb.title}</span>
                    ) : crumb.href ? (
                      <Link href={crumb.href}>{crumb.title}</Link>
                    ) : (
                      crumb.title
                    )}
                    {crumb.count !== undefined && (
                      <span className="collection-count">{crumb.count}</span>
                    )}
                  </>
                )}
                {!last && <ChevronRight size={14} aria-hidden />}
              </li>
            );
          })}
        </ol>
      </div>
      <div className="workbench-bar-tools">
        {gallery && <GallerySort />}
        <GitHubStarLink
          source="component-bar"
          className="workbench-github"
          aria-label={`${siteConfig.title} on GitHub`}
        >
          <span className="workbench-github-label">GitHub</span>
        </GitHubStarLink>
      </div>
    </nav>
  );
}

export function ComponentPagerBar() {
  const { items, index, item } = useCurrent();
  const router = useRouter();
  const previousHref = item ? items[index - 1]?.href : undefined;
  const nextHref = item ? items[index + 1]?.href : undefined;
  // Back and Next are the likeliest next pages; fetch them once the reader engages and the
  // browser is idle, so they never compete with the page being opened.
  const interacted = useFirstInteraction();
  useEffect(() => {
    if (!interacted) return;
    const preload = () => {
      for (const href of [nextHref, previousHref]) if (href) preloadPage(router, href);
    };
    return whenIdle(preload, 3000, 1000);
  }, [interacted, router, nextHref, previousHref]);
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
