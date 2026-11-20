import { Suspense } from "react";
import { ComponentGallery } from "@/components/component-gallery";
import { getCategoryDescriptions, getComponentLibrary } from "@/lib/component-library";
import { getLibraryCollections } from "@/lib/component-taxonomy";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Components",
  description:
    "Explore animated React components by category. Preview interactions, search the library, and copy the code into your next project.",
  path: "/components",
  keywords: ["component library", "React UI categories", "animated components index"],
});

export default function ComponentsPage() {
  const items = getComponentLibrary();
  return (
    <Suspense>
      <ComponentGallery
        items={items}
        collections={getLibraryCollections(items)}
        descriptions={getCategoryDescriptions()}
      />
    </Suspense>
  );
}
