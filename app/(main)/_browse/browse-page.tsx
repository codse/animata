import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ComponentGallery } from "@/components/component-gallery";
import { getComponentLibrary } from "@/lib/component-library";
import {
  type ComponentGroupSlug,
  categoryAtPath,
  getLibraryCollections,
} from "@/lib/component-taxonomy";

import { categoryParams } from "./browse";

/** The gallery for a group, or for one of its categories. */
export function BrowsePage({ group, category }: { group: ComponentGroupSlug; category?: string }) {
  if (category !== undefined && !categoryParams(group).some((item) => item.category === category))
    notFound();
  const items = getComponentLibrary();
  return (
    <Suspense>
      <ComponentGallery
        items={items}
        collections={getLibraryCollections(items)}
        collectionPage={{
          collection: group,
          section: category === undefined ? undefined : categoryAtPath(group, category),
        }}
      />
    </Suspense>
  );
}
