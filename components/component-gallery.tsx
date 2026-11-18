"use client";

import { ChevronDown, Search, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import CarbonAds from "@/components/ads";
import {
  galleryFilterActions,
  readGalleryFilters,
  useGalleryFilters,
} from "@/components/gallery-filters";
import { LibraryPreview } from "@/components/library-preview";
import {
  LibraryLink,
  LibraryBrowseLink as Link,
  useSlidingPill,
} from "@/components/library-transitions";
import type { LibraryComponent } from "@/lib/component-library";
import { getCollectionHref, type LibraryCollection } from "@/lib/component-taxonomy";

const PAGE_SIZE = 24;

function matchItems(
  items: LibraryComponent[],
  collection: string | undefined,
  section: string | undefined,
  query: string,
) {
  const tokens = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return items.filter(
    (item) =>
      (!collection || item.collection === collection) &&
      (!section || item.section === section) &&
      tokens.every((token) =>
        `${item.title} ${item.description} ${item.categoryTitle} ${item.group}`
          .toLowerCase()
          .includes(token),
      ),
  );
}

/**
 * One tile. Memoized on the item, so changing filters only mounts tiles that enter the
 * results and unmounts those that leave; tiles that stay keep their running preview.
 */
const GalleryTile = memo(function GalleryTile({ item }: { item: LibraryComponent }) {
  return (
    <li className="collection-item">
      <div className="collection-example">
        <LibraryPreview item={item} />
      </div>
      <div className="collection-caption">
        <h2>
          {/* A stretched link covers the tile without wrapping previews that contain links. */}
          {/* Prefetching every tile as it scrolls past would fetch the whole catalog. */}
          <LibraryLink href={item.href} className="example-link" prefetch={false}>
            {item.title}
          </LibraryLink>
        </h2>
        <span>{item.categoryTitle}</span>
      </div>
    </li>
  );
});

const GalleryGrid = memo(function GalleryGrid({
  items,
  pending,
}: {
  items: LibraryComponent[];
  pending: boolean;
}) {
  return (
    <ul className="collection-grid" data-pending={pending || undefined}>
      {items.map((item) => (
        <GalleryTile key={item.href} item={item} />
      ))}
    </ul>
  );
});

export function ComponentGallery({
  items,
  collections,
  discover = false,
  collectionPage,
}: {
  items: LibraryComponent[];
  collections: LibraryCollection[];
  discover?: boolean;
  collectionPage?: { collection: string; section?: string };
}) {
  const searchId = useId();
  const reducedMotion = useReducedMotion();
  const [keyboard, setKeyboard] = useState(false);
  const filtersMounted = useRef(false);
  const immediate = Boolean(reducedMotion || keyboard);
  const resizeTransition = { duration: immediate ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] as const };
  const searchRef = useRef<HTMLInputElement>(null);
  const filters = useGalleryFilters();
  // The active filter and the search field update at once; the grid follows at lower priority.
  const results = useDeferredValue(filters);
  const isPending = results !== filters;
  const query = filters.q;
  const sort = filters.sort;
  const setQuery = (value: string) => galleryFilterActions.update({ q: value || null });
  const singleCollection = collections.length === 1 ? collections[0] : undefined;
  const collection =
    singleCollection ??
    collections.find((item) => item.slug === (collectionPage?.collection ?? filters.collection));
  const section = collection?.sections.find(
    (item) => item.slug === (collectionPage?.section ?? filters.section),
  );
  const resultsCollection =
    singleCollection ??
    collections.find((item) => item.slug === (collectionPage?.collection ?? results.collection));
  const resultsSection = resultsCollection?.sections.find(
    (item) => item.slug === (collectionPage?.section ?? results.section),
  );
  const selectedCategory = collection?.slug;
  const categoryRef = useSlidingPill(selectedCategory);
  const sectionRef = useSlidingPill(`${collection?.slug ?? ""}:${section?.slug ?? "all"}`);
  const base = discover ? "/" : "/components";
  function browseHref(collectionSlug?: string, sectionSlug?: string) {
    const [path, filters] = getCollectionHref(collectionSlug, sectionSlug, base).split("?");
    const params = new URLSearchParams(filters);
    if (query) params.set("q", query);
    if (sort !== "featured") params.set("sort", sort);
    return params.size ? `${path}?${params}` : path;
  }

  // A filtered URL starts hidden over the unfiltered static grid; reveal once the grid matches it.
  useEffect(() => {
    if (results === readGalleryFilters()) delete document.documentElement.dataset.browseQuery;
  }, [results]);

  useEffect(() => {
    const pointer = () => setKeyboard(false);
    const key = () => setKeyboard(true);
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", key, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", key, true);
    };
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: useSlidingPill returns a stable ref; selection triggers recentering.
  useEffect(() => {
    const observers = [categoryRef.current, sectionRef.current].flatMap((nav) => {
      const active = nav?.querySelector<HTMLElement>("[aria-current]");
      if (!nav || !active) return [];
      const center = (animate: boolean) => {
        const left = Math.max(0, active.offsetLeft - nav.clientWidth / 2 + active.offsetWidth / 2);
        nav.scrollTo({ left, behavior: animate ? "smooth" : "instant" });
      };
      center(filtersMounted.current && !immediate);
      let first = true;
      const observer = new ResizeObserver(() => {
        if (first) {
          first = false;
          return;
        }
        center(false);
      });
      observer.observe(nav);
      return [observer];
    });
    filtersMounted.current = true;
    return () =>
      observers.forEach((observer) => {
        observer.disconnect();
      });
  }, [selectedCategory, section?.slug, immediate]);

  const filtered = useMemo(() => {
    const result = matchItems(items, resultsCollection?.slug, resultsSection?.slug, results.q);
    if (results.sort === "az") result.sort((a, b) => a.title.localeCompare(b.title));
    if (results.sort === "recent")
      result.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
    return result;
  }, [items, results, resultsCollection, resultsSection]);
  // The count follows the active filter at once, ahead of the deferred grid.
  const count = useMemo(
    () => matchItems(items, collection?.slug, section?.slug, filters.q).length,
    [items, collection, section, filters.q],
  );

  // The page count belongs to one filter; a new filter starts again from the first page.
  const filterKey = `${resultsCollection?.slug}:${resultsSection?.slug}:${results.q}:${results.sort}`;
  const [page, setPage] = useState({ key: filterKey, count: PAGE_SIZE });
  const visibleCount = page.key === filterKey ? page.count : PAGE_SIZE;
  const visible = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  // Load the next page of tiles before the reader reaches the end of the list.
  const moreRef = useRef<HTMLDivElement>(null);
  const hasMore = filtered.length > visibleCount;
  // biome-ignore lint/correctness/useExhaustiveDependencies: re-observe after each page so a sentinel still in range loads the next one.
  useEffect(() => {
    const node = moreRef.current;
    if (!node || !hasMore) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting)
          setPage((current) => ({
            key: filterKey,
            count: (current.key === filterKey ? current.count : PAGE_SIZE) + PAGE_SIZE,
          }));
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, visibleCount, filterKey]);

  return (
    <main
      id="main-content"
      className="collection"
      data-collection={collection ? "category" : "all"}
    >
      <header className="collection-heading">
        <div className="collection-heading-label">
          <h1>{section?.title ?? collection?.title ?? (discover ? "Explore" : "Components")}</h1>
          <span className="collection-count">{count}</span>
        </div>
        <div className="collection-heading-actions">
          <div className="collection-search">
            <Search size={15} aria-hidden="true" />
            <label htmlFor={searchId} className="sr-only">
              Search components
            </label>
            <input
              id={searchId}
              ref={searchRef}
              value={query}
              placeholder="Search components…"
              onChange={(event) => setQuery(event.target.value)}
            />
            <button
              type="button"
              aria-label="Clear search"
              disabled={!query}
              aria-hidden={!query}
              tabIndex={query ? 0 : -1}
              data-visible={Boolean(query)}
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
            >
              <X size={15} />
            </button>
          </div>
          <div className="collection-sort">
            <label className="sr-only" htmlFor={`${searchId}-sort`}>
              Sort components
            </label>
            <select
              id={`${searchId}-sort`}
              value={sort}
              onChange={(event) =>
                galleryFilterActions.update({
                  sort: event.target.value === "featured" ? null : event.target.value,
                })
              }
            >
              <option value="featured">Selected</option>
              <option value="recent">Latest</option>
              <option value="az">A–Z</option>
            </select>
            <ChevronDown size={13} aria-hidden="true" />
          </div>
        </div>
      </header>
      <div className="[&:not(:has(#carbonads))]:hidden">
        <CarbonAds />
      </div>
      <div className="collection-filter-bars">
        {!singleCollection && (
          <div className="collection-toolbar">
            <Link
              className="collection-category-all"
              href={browseHref()}
              scroll={false}
              aria-current={!collection ? "page" : undefined}
            >
              All
            </Link>
            <nav
              ref={categoryRef}
              className="collection-categories t-tabs"
              aria-label="Component collections"
            >
              <span className="t-tabs-pill" aria-hidden="true" />
              {collections.map((category) => (
                <Link
                  className="t-tab"
                  key={category.slug}
                  href={browseHref(category.slug)}
                  scroll={false}
                  aria-current={selectedCategory === category.slug ? "page" : undefined}
                >
                  {category.title}
                </Link>
              ))}
            </nav>
          </div>
        )}
        <AnimatePresence initial={false}>
          {collection && (
            <motion.div
              key="subsections"
              className="collection-subsection-reveal"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={resizeTransition}
            >
              <nav
                ref={sectionRef}
                className="collection-subsections t-tabs"
                aria-label={`${collection.title} subsections`}
              >
                <span className="t-tabs-pill" aria-hidden="true" />
                <Link
                  className="t-tab"
                  href={browseHref(collection.slug)}
                  scroll={false}
                  aria-current={!section ? "page" : undefined}
                >
                  All {collection.title.toLowerCase()}
                </Link>
                {collection.sections.map((item) => (
                  <Link
                    className="t-tab"
                    key={item.slug}
                    href={browseHref(collection.slug, item.slug)}
                    scroll={false}
                    aria-current={section?.slug === item.slug ? "page" : undefined}
                  >
                    {item.title}
                  </Link>
                ))}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <span role="status" className="sr-only">
        {count} {count === 1 ? "component" : "components"}
      </span>
      <div className="collection-results">
        <GalleryGrid items={visible} pending={isPending} />
        {!filtered.length && (
          <div className="collection-empty">
            <h2>No matches.</h2>
            <p>Try another component name.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                searchRef.current?.focus();
              }}
            >
              Clear search
            </button>
          </div>
        )}
        {hasMore && <div ref={moreRef} className="collection-more" aria-hidden="true" />}
      </div>
    </main>
  );
}
