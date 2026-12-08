import { ComponentGallery } from "@/components/component-gallery";
import { categoryAtPath, getLibraryCollections } from "@/lib/component-taxonomy";
import type { loadBrowse } from "./browse-loader";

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
