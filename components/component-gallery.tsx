"use client";

import { ArrowUpRight } from "lucide-react";
import {
  memo,
  type ReactNode,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import CarbonAds from "@/components/ads";
import { readGalleryFilters, useGalleryFilters } from "@/components/gallery-filters";
import { GallerySubscribe } from "@/components/gallery-subscribe";
import { HouseAd } from "@/components/house-ad";
import { LibraryPreview } from "@/components/library-preview";
import { LibraryLink } from "@/components/library-transitions";
import { ProCoinTile } from "@/components/pro-ad";
import { ProBadge } from "@/components/pro-badge";
import { useHasPro } from "@/hooks/use-has-pro";
import type { LibraryComponent } from "@/lib/component-library";
import type { LibraryCollection } from "@/lib/component-taxonomy";
import { isNewSince, useNewSince } from "@/lib/visitor";

const PAGE_SIZE = 24;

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
  showPro,
  isNew,
}: {
  item: LibraryComponent;
  showCategory: boolean;
  showPro: boolean;
  /** Added since the visitor's previous visit. */
  isNew: boolean;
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
            {item.pro && showPro && <ProBadge />}
            {isNew && !item.pro && (
              <span className="collection-new">
                <span className="sr-only">, </span>New
              </span>
            )}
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

/** The sponsor's tile. For people who have Pro it lists the latest components instead. */
function GallerySponsor() {
  const hasPro = useHasPro();
  const { sort } = useGalleryFilters();
  // Sorted by newest, the grid itself starts with the same components.
  if (hasPro && sort === "recent") return null;
  return (
    <li className="collection-item collection-sponsor">
      <div className="collection-example">
        <div className="collection-caption">
          <div className="collection-tab">
            <h2>
              {hasPro ? (
                "Latest"
              ) : (
                <>
                  <span className="sponsor-label">Sponsor</span>
                  <span className="house-label">From Animata</span>
                </>
              )}
            </h2>
          </div>
        </div>
        <div className="collection-stage">
          <CarbonAds placement="gallery" fallback={<HouseAd source="gallery_house_ad" />} />
        </div>
      </div>
    </li>
  );
}

// Built once, so the memoized grid and the loaded ad survive filter changes.
const PRO = <ProCoinTile key="pro" />;
const SPONSOR = <GallerySponsor key="sponsor" />;

/**
 * Pro takes the second place and the sponsor the eighth, whatever the filter or sort. In a view
 * too short to reach it, the sponsor comes last. For someone who has Pro the second place is empty,
 * so everything after it moves up by one.
 */
function withAds(tiles: ReactNode[]) {
  if (!tiles.length) return tiles;
  return [tiles[0], PRO, ...tiles.slice(1, 6), SPONSOR, ...tiles.slice(6)];
}

const GalleryGrid = memo(function GalleryGrid({
  items,
  pending,
  showCategory,
  pro,
}: {
  items: LibraryComponent[];
  pending: boolean;
  showCategory: boolean;
  pro: boolean;
}) {
  const newSince = useNewSince();
  const tiles = items.map((item) => (
    <GalleryTile
      key={item.href}
      item={item}
      showCategory={showCategory}
      showPro={!pro}
      isNew={isNewSince(item.date, newSince)}
    />
  ));
  return (
    <ul className="collection-grid" data-pending={pending || undefined}>
      {/* The Pro grid has no ads. */}
      {pro ? tiles : withAds(tiles)}
    </ul>
  );
});

export function ComponentGallery({
  items,
  collections,
  discover = false,
  collectionPage,
  pro = false,
}: {
  items: LibraryComponent[];
  collections: LibraryCollection[];
  discover?: boolean;
  collectionPage?: { collection: string; section?: string };
  /** The grid of Pro components: no badge on each tile, since all of them are Pro, and no ad. */
  pro?: boolean;
}) {
  const filters = useGalleryFilters();
  // The active filter and the search field update at once; the grid follows at lower priority.
  const results = useDeferredValue(filters);
  const isPending = results !== filters;
  // The Pro grid always shows everything, so a filter left in its URL does nothing.
  const singleCollection = !pro && collections.length === 1 ? collections[0] : undefined;
  const collection =
    singleCollection ??
    collections.find(
      (item) =>
        item.slug === (collectionPage?.collection ?? (pro ? undefined : filters.collection)),
    );
  const section = collection?.sections.find(
    (item) => item.slug === (collectionPage?.section ?? filters.section),
  );
  const resultsCollection =
    singleCollection ??
    collections.find(
      (item) =>
        item.slug === (collectionPage?.collection ?? (pro ? undefined : results.collection)),
    );
  const resultsSection = resultsCollection?.sections.find(
    (item) => item.slug === (collectionPage?.section ?? results.section),
  );
  // A filtered URL starts hidden over the unfiltered static grid; reveal once the grid matches it.
  useEffect(() => {
    if (results === readGalleryFilters()) delete document.documentElement.dataset.browseQuery;
  }, [results]);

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

  const title = pro
    ? "All Pro components"
    : (section?.title ?? (discover ? "Explore" : (collection?.title ?? "Components")));

  return (
    <main
      id="main-content"
      className="collection"
      data-collection={collection ? "category" : "all"}
    >
      {/* The top bar names the page and holds sort; the heading stays for screen readers. */}
      <h1 className="sr-only">{title}</h1>
      <span role="status" className="sr-only">
        {count} {count === 1 ? "component" : "components"}
      </span>
      <div className="collection-results">
        <GalleryGrid items={visible} pending={isPending} showCategory={!section} pro={pro} />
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
