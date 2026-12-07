import { ComponentGallery } from "@/components/component-gallery";
import {
  type ComponentGroupSlug,
  categoryAtPath,
  getLibraryCollections,
} from "@/lib/component-taxonomy";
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

export function BrowseView({ data }: { data: Awaited<ReturnType<typeof loadBrowse>> }) {
  return (
    <ComponentGallery
      items={data.items}
      collections={getLibraryCollections(data.items)}
      // /components with no category is the whole library, not only the Components group.
      collectionPage={
        data.group === "components" && data.category === undefined
          ? undefined
          : {
              collection: data.group,
              section:
                data.category === undefined ? undefined : categoryAtPath(data.group, data.category),
            }
      }
    />
  );
}
