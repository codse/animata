import type { MetadataRoute } from "next";

import { buildLibrarySitemap } from "@/lib/sitemap";

/** The pages listed in /sitemap.xml. A site built from this codebase changes this file. */
export function siteSitemap(): MetadataRoute.Sitemap {
  return buildLibrarySitemap();
}
