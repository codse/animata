import type { MetadataRoute } from "next";

import { blogs as allBlogs, docs as allDocs } from "#site/content";
import { siteConfig } from "@/config/site";
import { getComponentCategories } from "@/lib/component-categories";
import { componentGroups } from "@/lib/component-taxonomy";
import { isCategoryIndexDoc } from "@/lib/published-docs";

/** Every public page of the component library: browse pages, docs and blog posts. */
export function buildLibrarySitemap(): MetadataRoute.Sitemap {
  const domain = (process.env.NEXT_PUBLIC_APP_URL || siteConfig.url).replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${domain}/`, lastModified: now },
    { url: `${domain}/components`, lastModified: now },
    { url: `${domain}/resources`, lastModified: now },
    { url: `${domain}/credits`, lastModified: now },
    { url: `${domain}/text-animations`, lastModified: now },
    { url: `${domain}/easings`, lastModified: now },
    { url: `${domain}/blog`, lastModified: now },
    { url: `${domain}/pro`, lastModified: now },
    { url: `${domain}/terms`, lastModified: now },
    { url: `${domain}/privacy`, lastModified: now },
    { url: `${domain}/refunds`, lastModified: now },
  ];

  // Groups and the categories that have components, at their browse paths.
  const browseRoutes: MetadataRoute.Sitemap = [
    ...componentGroups
      .filter((group) => group.href !== "/components")
      .map((group) => ({ url: `${domain}${group.href}`, lastModified: now })),
    ...getComponentCategories().map((category) => ({
      url: `${domain}${category.href}`,
      lastModified: now,
    })),
  ];

  const docRoutes = allDocs.flatMap((doc) =>
    doc.published && !isCategoryIndexDoc(doc)
      ? [
          {
            url: `${domain}${doc.slug}`,
            lastModified: doc.dateModified ?? doc.date ?? now,
          },
        ]
      : [],
  );

  const blogRoutes = allBlogs.flatMap((blog) =>
    blog.published && blog.slug !== "/blog"
      ? [
          {
            url: `${domain}${blog.slug}`,
            lastModified: blog.dateModified ?? blog.date ?? now,
          },
        ]
      : [],
  );

  // Every Pro component in one grid; a build without the Pro files has no such page.
  if (allDocs.some((doc) => doc.published && doc.pro))
    staticRoutes.push({ url: `${domain}/pro/all`, lastModified: now });

  return [...staticRoutes, ...browseRoutes, ...docRoutes, ...blogRoutes];
}
