"use client";

import { ArrowDownUp, ArrowUpRight, ChevronDown, Search, X } from "lucide-react";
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

const SORTS = [
  { value: "featured", label: "Featured" },
  { value: "recent", label: "Newest" },
  { value: "az", label: "A–Z" },
] as const;

function matchItems(
  items: LibraryComponent[],
  collection: string | undefined,
  section: string | undefined,
  query = "",
) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return items.filter(
    (item) =>
      (!collection || item.collection === collection) &&
      (!section || item.section === section) &&
      words.every((word) =>
        `${item.title} ${item.description} ${item.categoryTitle}`.toLowerCase().includes(word),
      ),
  );
}

/**
 * One tile. Memoized on the item, so changing filters only mounts tiles that enter the
 * results and unmounts those that leave; tiles that stay keep their running preview.
 */
const GalleryTile = memo(function GalleryTile({
  item,
  showCategory,
}: {
  item: LibraryComponent;
  showCategory: boolean;
}) {
  return (
    <li className="collection-item">
      {/* One object: the name and category on top, the preview centered in the card. */}
      <div className="collection-example">
        <div className="collection-caption">
          <h2>
            {/* A stretched link covers the tile without wrapping previews that contain links. */}
            {/* Prefetching every tile as it scrolls past would fetch the whole catalog. */}
            <LibraryLink href={item.href} className="example-link" prefetch={false}>
              {item.title}
            </LibraryLink>
          </h2>
          {showCategory && <span>{item.categoryTitle}</span>}
          <ArrowUpRight size={14} aria-hidden="true" />
        </div>
        <div className="collection-stage">
          <LibraryPreview item={item} />
        </div>
      </div>
    </li>
  );
});

const GalleryGrid = memo(function GalleryGrid({
  items,
  pending,
  showCategory,
}: {
  items: LibraryComponent[];
  pending: boolean;
  showCategory: boolean;
}) {
  return (
    <ul className="collection-grid" data-pending={pending || undefined}>
      {items.map((item) => (
        <GalleryTile key={item.href} item={item} showCategory={showCategory} />
      ))}
    </ul>
  );
});

export function ComponentGallery({
  items,
  collections,
  discover = false,
  collectionPage,
  descriptions = {},
}: {
  items: LibraryComponent[];
  collections: LibraryCollection[];
  discover?: boolean;
  collectionPage?: { collection: string; section?: string };
  /** One line per category slug, shown under the title. */
  descriptions?: Record<string, string>;
}) {
  const sortId = useId();
  const reducedMotion = useReducedMotion();
  const [keyboard, setKeyboard] = useState(false);
  const filtersMounted = useRef(false);
  const immediate = Boolean(reducedMotion || keyboard);
  const resizeTransition = { duration: immediate ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] as const };
  const filters = useGalleryFilters();
  // The active filter and the search field update at once; the grid follows at lower priority.
  const results = useDeferredValue(filters);
  const isPending = results !== filters;
  const sort = filters.sort;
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
  const sortRef = useSlidingPill(filters.sort);
  const filterRef = useRef<HTMLInputElement>(null);
  // F focuses the filter, unless the reader is already typing somewhere.
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key !== "f" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement;
      if (target.isContentEditable || target.closest("input, textarea, select")) return;
      event.preventDefault();
      filterRef.current?.focus();
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);
  const base = discover ? "/" : "/components";
  function browseHref(collectionSlug?: string, sectionSlug?: string) {
    const [path, filters] = getCollectionHref(collectionSlug, sectionSlug, base).split("?");
    const params = new URLSearchParams(filters);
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

  // Chip rows fade only at an edge with more chips behind it, so a scrolled row never looks cut.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the subsection row mounts with its collection.
  useEffect(() => {
    const navs = [categoryRef.current, sectionRef.current].flatMap((nav) => (nav ? [nav] : []));
    const cleanups = navs.map((nav) => {
      const update = () => {
        nav.toggleAttribute("data-fade-start", nav.scrollLeft > 1);
        nav.toggleAttribute(
          "data-fade-end",
          nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1,
        );
      };
      update();
      nav.addEventListener("scroll", update, { passive: true });
      const observer = new ResizeObserver(update);
      observer.observe(nav);
      return () => {
        nav.removeEventListener("scroll", update);
        observer.disconnect();
      };
    });
    return () => {
      for (const cleanup of cleanups) cleanup();
    };
  }, [collection?.slug]);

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
  const filterKey = `${resultsCollection?.slug}:${resultsSection?.slug}:${results.sort}:${results.q}`;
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

  // Mark the filter row while it is stuck, so it can draw its top fill and bottom edge.
  const barRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const stuck = bar.getBoundingClientRect().top <= parseFloat(getComputedStyle(bar).top) + 0.5;
      bar.toggleAttribute("data-stuck", stuck && window.scrollY > 0);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  const title = section?.title ?? (discover ? "Explore" : (collection?.title ?? "Components"));

  return (
    <main
      id="main-content"
      className="collection"
      data-collection={collection ? "category" : "all"}
    >
      {/* One row: the title and its count, the category tabs when the sidebar is not on screen,
          then filter and sort. Only this row sticks; the description scrolls away under it. */}
      <div ref={barRef} className="collection-filter-bars">
        <h1 className="collection-title">
          {title}
          <span className="collection-count">{count}</span>
        </h1>
        <div className="collection-filter-stack">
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
                    All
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
        <div className="collection-tools">
          <div className="collection-search" data-active={filters.q ? "" : undefined}>
            <Search size={15} aria-hidden="true" />
            <input
              ref={filterRef}
              type="search"
              value={filters.q}
              placeholder={`Filter ${title.toLowerCase()}`}
              aria-keyshortcuts="F"
              aria-label="Filter components by name or description"
              onChange={(event) => galleryFilterActions.update({ q: event.target.value || null })}
              onKeyDown={(event) => {
                if (event.key === "Escape") galleryFilterActions.update({ q: null });
              }}
            />
            {filters.q ? (
              <button
                type="button"
                aria-label="Clear filter"
                onClick={() => galleryFilterActions.update({ q: null })}
              >
                <X size={14} aria-hidden="true" />
              </button>
            ) : (
              <kbd>F</kbd>
            )}
          </div>
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset breaks the inline segmented layout. */}
          <div
            ref={sortRef}
            className="collection-sort-segments t-tabs"
            role="group"
            aria-label="Sort components"
          >
            <span className="t-tabs-pill" aria-hidden="true" />
            {SORTS.map((option) => (
              <button
                key={option.value}
                type="button"
                className="t-tab"
                aria-pressed={sort === option.value}
                onClick={() =>
                  galleryFilterActions.update({
                    sort: option.value === "featured" ? null : option.value,
                  })
                }
              >
                {option.label}
              </button>
            ))}
          </div>
          {/* Phones keep the compact native picker. */}
          <div className="collection-sort">
            <label className="sr-only" htmlFor={`${sortId}-sort`}>
              Sort components
            </label>
            <ArrowDownUp size={14} aria-hidden="true" />
            <select
              id={`${sortId}-sort`}
              value={sort}
              onChange={(event) =>
                galleryFilterActions.update({
                  sort: event.target.value === "featured" ? null : event.target.value,
                })
              }
            >
              {SORTS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDown size={13} aria-hidden="true" />
          </div>
        </div>
      </div>
      <p className="collection-description">
        {section ? descriptions[section.slug] : collection?.description}
      </p>
      <div className="[&:not(:has(#carbonads))]:hidden">
        <CarbonAds />
      </div>
      <span role="status" className="sr-only">
        {count} {count === 1 ? "component" : "components"}
      </span>
      <div className="collection-results">
        {!filtered.length && !isPending && (
          <div className="collection-empty">
            <h2>Nothing matches “{results.q}”</h2>
            <button type="button" onClick={() => galleryFilterActions.update({ q: null })}>
              Clear the filter
            </button>
          </div>
        )}
        <GalleryGrid items={visible} pending={isPending} showCategory={!section} />
        {hasMore && <div ref={moreRef} className="collection-more" aria-hidden="true" />}
      </div>
    </main>
  );
}
