import { blogs } from "#site/content";
import { getComponentLibrary } from "@/lib/component-library";
import { getLibraryCollections } from "@/lib/component-taxonomy";
import { getPublishedDocs } from "@/lib/published-docs";

const pageTitles: Record<string, string> = {
  "/resources": "Resources",
  "/credits": "Inspiration",
  "/text-animations": "Text Animations",
  "/easings": "Easings",
};

export function loadShell() {
  const collections = getLibraryCollections(getComponentLibrary());
  const titles: Record<string, string> = Object.fromEntries([
    ...getPublishedDocs().map((doc) => [doc.slug, doc.title]),
    ...blogs.map((blog) => [blog.slug, blog.title]),
    ...Object.entries(pageTitles),
  ]);
  return { collections, titles };
}

export function loadGallery() {
  return { items: getComponentLibrary() };
}
