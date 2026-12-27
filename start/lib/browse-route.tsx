import { useEffect } from "react";
import { ComponentGallery } from "@/components/component-gallery";
import { whenNetworkStill } from "@/hooks/use-first-interaction";
import { categoryAtPath, getLibraryCollections } from "@/lib/component-taxonomy";
import type { loadBrowse } from "./browse-loader";
import { prefetchDocsRoute } from "./route-prefetch";
import { loadStoryLoaders } from "./story-preload";

/** Gets what a gallery's previews need, and the code of the page its tiles lead to. */
export function useGalleryPreloads() {
  useEffect(() => {
    loadStoryLoaders().catch(() => {});
    // A gallery visit usually ends in a component page: have its code ready for the click.
    return whenNetworkStill(prefetchDocsRoute);
  }, []);
}

export function BrowseView({ data }: { data: Awaited<ReturnType<typeof loadBrowse>> }) {
  useGalleryPreloads();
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
