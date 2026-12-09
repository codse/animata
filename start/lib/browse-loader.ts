import type { ComponentGroupSlug } from "@/lib/component-taxonomy";
import { type BrowseHead, getBrowseHead } from "../server/browse";
import { type GalleryData, getGallery } from "../server/shell";
import { fetchStaticData, readsStaticData } from "./static-data";

/** Gallery items (shared by every gallery page, fetched once) and this page's head tags. */
export async function loadBrowse(group: ComponentGroupSlug, category?: string) {
  const [gallery, head] = readsStaticData
    ? await Promise.all([
        fetchStaticData<GalleryData>("gallery", ""),
        fetchStaticData<BrowseHead>("browse", `${group}/${category ?? "index"}`),
      ])
    : await Promise.all([getGallery(), getBrowseHead({ data: { group, category } })]);
  return { items: gallery.items, head, group, category };
}
