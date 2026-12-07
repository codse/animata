import { createFileRoute } from "@tanstack/react-router";
import { ComponentGallery } from "@/components/component-gallery";
import { getLibraryCollections } from "@/lib/component-taxonomy";
import { getGallery } from "../../server/gallery";

export const Route = createFileRoute("/_main/components")({
  loader: () => getGallery(),
  head: () => ({ meta: [{ title: "Components | Animata" }] }),
  component: ComponentsPage,
});

function ComponentsPage() {
  const { items } = Route.useLoaderData();
  return <ComponentGallery items={items} collections={getLibraryCollections(items)} />;
}
