import { createFileRoute } from "@tanstack/react-router";
import { ComponentGallery } from "@/components/component-gallery";
import { getLibraryCollections } from "@/lib/component-taxonomy";
import { fetchStaticData, readsStaticData } from "../../lib/static-data";
import { type GalleryData, getGallery } from "../../server/shell";

export const Route = createFileRoute("/_main/components")({
  loader: () => (readsStaticData ? fetchStaticData<GalleryData>("gallery", "") : getGallery()),
  head: () => ({ meta: [{ title: "Components | Animata" }] }),
  component: ComponentsPage,
});

function ComponentsPage() {
  const { items } = Route.useLoaderData();
  return <ComponentGallery items={items} collections={getLibraryCollections(items)} />;
}
