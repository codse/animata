import { notFound } from "@tanstack/react-router";
import type { ComponentGroupSlug } from "@/lib/component-taxonomy";
import { type BrowseHead, getBrowseHead } from "../server/browse";
import { type GalleryData, getGallery } from "../server/shell";
import { fetchStaticData, readsStaticData } from "./static-data";

const loadGalleryItems = async () =>
  (readsStaticData ? await fetchStaticData<GalleryData>("gallery", "") : await getGallery()).items;

/** Every Pro component. A build without the Pro files has none, so it has no such page. */
export async function loadProGallery() {
  const items = (await loadGalleryItems()).filter((item) => item.pro);
  if (!items.length) throw notFound();
  return { items };
}

/** Gallery items (shared by every gallery page, fetched once) and this page's head tags. */
export async function loadBrowse(group: ComponentGroupSlug, category?: string) {
  const [items, head] = await Promise.all([
    loadGalleryItems(),
    readsStaticData
      ? fetchStaticData<BrowseHead>("browse", `${group}/${category ?? "index"}`)
      : getBrowseHead({ data: { group, category } }),
  ]);
  return { items, head, group, category };
}
