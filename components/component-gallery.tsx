"use client";

import { ArrowDownUp, ArrowUpRight, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import CarbonAds from "@/components/ads";
import {
  galleryFilterActions,
  readGalleryFilters,
  useGalleryFilters,
} from "@/components/gallery-filters";
import { GallerySubscribe } from "@/components/gallery-subscribe";
import { GitHubStarLink } from "@/components/github-star-link";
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
) {
  return items.filter(
    (item) =>
      (!collection || item.collection === collection) && (!section || item.section === section),
  );
}

/**
 * A pen flourish: a dot, a wave rolling toward the note, one loop, and a tail. The end of the
 * gallery has one on each side, mirrored, and they draw themselves in when the note scrolls in.
 */
function Flourish() {
  return (
    <svg className="collection-flourish" width="96" height="16" viewBox="0 0 96 16" fill="none">
      <circle cx="3" cy="8" r="1.5" fill="currentColor" />
      <path
        d="M7 8C12 3.5 17 3.5 22 8S32 12.5 37 8 47 3.5 52 8C56 11.5 62 12.5 68 10.5 74 8.5 75 3.5 71.5 3 68 2.5 66.5 7 69 10 72 13.5 82 10 93 8"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Each gallery view gets its own sign-off, picked from its title so it stays put on reload. */
const END_LINES = [
  "You’ve reached the end",
  "This is the end",
  "Want more? Make one",
  "That’s the whole folder",
  "Roll credits",
  "Nothing left to scroll",
  "End of the line",
  "Fin",
  "You scrolled it all",
  "No more where those came from",
  "The rest is up to you",
  "Scroll back up, it’s fine",
  "Out of tiles, not ideas",
  "That’s a wrap",
];

function endLine(title: string) {
  let hash = 0;
  for (const char of title) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return END_LINES[Math.abs(hash) % END_LINES.length];
}

/** Marks the end of the gallery once its last tile has loaded. */
function GalleryEnd({ title }: { title: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setDrawn(true);
      observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return (
    <p ref={ref} className="collection-end" data-drawn={drawn ? "" : undefined}>
      <Flourish />
      <span>{endLine(title)}</span>
      <Flourish />
    </p>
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
      {/* One object shaped like a folder: the name on its tab, an arrow in the notch beside it,
          the preview in the body, and the category along its bottom edge. */}
      <div className="collection-example">
        <div className="collection-caption">
          <div className="collection-tab">
            <h2>
              {/* Only the name and the arrow open the page; the preview is there to look at. */}
              {/* Prefetching every tile as it scrolls past would fetch the whole catalog. */}
              <LibraryLink href={item.href} className="example-link" prefetch={false}>
                {item.title}
              </LibraryLink>
            </h2>
          </div>
          {/* The same destination as the name, so it stays out of the tab order and the tree. */}
          <LibraryLink
            href={item.href}
            className="collection-go"
            prefetch={false}
            tabIndex={-1}
            aria-hidden="true"
          >
            <ArrowUpRight size={12} />
          </LibraryLink>
        </div>
        <div className="collection-stage">
          <LibraryPreview item={item} />
          {showCategory && <span className="collection-category">{item.categoryTitle}</span>}
        </div>
      </div>
    </li>
  );
});

/**
 * The sponsor slot, shaped like a tile. It takes no space until an ad loads, so a view
 * without one keeps its grid unbroken.
 */
/** Our own card for the sponsor slot, for when no ad loads. */
function HouseAd() {
  return (
    <div className="house-ad">
      <p className="house-ad-title">Animata is free and open source.</p>
      <p className="house-ad-body">
        A star on GitHub helps more people find it, and you'll see each release as it ships.
      </p>
      <div className="house-ad-actions">
        <GitHubStarLink source="gallery_house_ad" className="house-ad-primary">
          Star on GitHub
        </GitHubStarLink>
        <a href="#gallery-subscribe-title" className="house-ad-secondary">
          Or get release emails
        </a>
      </div>
    </div>
  );
}

function GallerySponsor() {
  return (
    <li className="collection-item collection-sponsor">
      <div className="collection-example">
        <div className="collection-caption">
          <div className="collection-tab">
            <h2>
              <span className="sponsor-label">Sponsor</span>
              <span className="house-label">From Animata</span>
            </h2>
          </div>
        </div>
        <div className="collection-stage">
          <CarbonAds fallback={<HouseAd />} />
        </div>
      </div>
    </li>
  );
}

// Built once, so the memoized grid and the loaded ad survive filter changes.
const SPONSOR = <GallerySponsor key="sponsor" />;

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
      {/* The sponsor always takes the second place, whatever the filter or sort. */}
      {items.flatMap((item, index) => {
        const tile = <GalleryTile key={item.href} item={item} showCategory={showCategory} />;
        return index === 0 ? [tile, SPONSOR] : [tile];
      })}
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
    const result = matchItems(items, resultsCollection?.slug, resultsSection?.slug);
    if (results.sort === "az") result.sort((a, b) => a.title.localeCompare(b.title));
    if (results.sort === "recent")
      result.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
    return result;
  }, [items, results, resultsCollection, resultsSection]);
  // The count follows the active filter at once, ahead of the deferred grid.
  const count = useMemo(
    () => matchItems(items, collection?.slug, section?.slug).length,
    [items, collection, section],
  );

  // The page count belongs to one filter; a new filter starts again from the first page.
  const filterKey = `${resultsCollection?.slug}:${resultsSection?.slug}:${results.sort}`;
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

  const title = section?.title ?? (discover ? "Explore" : (collection?.title ?? "Components"));

  return (
    <main
      id="main-content"
      className="collection"
      data-collection={collection ? "category" : "all"}
    >
      {/* One row: the title and its count, the category tabs when the sidebar is not on screen,
          then filter and sort. It sticks, and the grid starts right under it. */}
      <div className="collection-filter-bars">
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
      <span role="status" className="sr-only">
        {count} {count === 1 ? "component" : "components"}
      </span>
      <div className="collection-results">
        <GalleryGrid items={visible} pending={isPending} showCategory={!section} />
        {hasMore && <div ref={moreRef} className="collection-more" aria-hidden="true" />}
        {!hasMore && filtered.length > 0 && (
          <>
            <GalleryEnd title={title} />
            <GallerySubscribe />
          </>
        )}
      </div>
    </main>
  );
}
