import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { blogs } from "#site/content";
import { getComponentLibrary } from "@/lib/component-library";
import { getLibraryCollections } from "@/lib/component-taxonomy";
import { getPublishedDocs } from "@/lib/published-docs";

const pageTitles: Record<string, string> = {
  "/resources": "Resources",
  "/credits": "Inspiration",
  "/text-animations": "Text Animations",
};

/** Sidebar and top bar data, written once at build time as a static JSON file. */
export const getShell = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .handler(async () => {
    const collections = getLibraryCollections(getComponentLibrary());
    const titles: Record<string, string> = Object.fromEntries([
      ...getPublishedDocs().map((doc) => [doc.slug, doc.title]),
      ...blogs.map((blog) => [blog.slug, blog.title]),
      ...Object.entries(pageTitles),
    ]);
    return { collections, titles };
  });
