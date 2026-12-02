import { Suspense } from "react";
import { groupMetadata } from "@/app/(main)/_browse/browse";
import { ComponentGallery } from "@/components/component-gallery";
import { getComponentLibrary } from "@/lib/component-library";
import { getLibraryCollections } from "@/lib/component-taxonomy";

export const metadata = groupMetadata("components");

export default function ComponentsPage() {
  const items = getComponentLibrary();
  return (
    <Suspense>
      <ComponentGallery items={items} collections={getLibraryCollections(items)} />
    </Suspense>
  );
}
