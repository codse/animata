import { createFileRoute } from "@tanstack/react-router";
import { ComponentGallery } from "@/components/component-gallery";
import { getLibraryCollections } from "@/lib/component-taxonomy";
import { createPageMetadata } from "@/lib/metadata";
import { loadProGallery } from "../../lib/browse-loader";
import { useGalleryPreloads } from "../../lib/browse-route";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "All Animata Pro components",
    description:
      "Every component in Animata Pro, in one grid: animated backgrounds, scheduling screens and more for React and Tailwind CSS.",
    path: "/pro/all",
  }),
);

export const Route = createFileRoute("/_main/pro_/all")({
  loader: loadProGallery,
  head: () => head,
  component: ProGalleryPage,
});

function ProGalleryPage() {
  const { items } = Route.useLoaderData();
  useGalleryPreloads();
  return <ComponentGallery items={items} collections={getLibraryCollections(items)} pro />;
}
