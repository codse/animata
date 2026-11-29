import type { HomeStats } from "@/app/(main)/_landing/home-stats";
import { docsConfig } from "@/config/docs";
import { siteStats } from "@/config/site-stats";

export function getHomeStats(): HomeStats {
  return {
    componentCount: siteStats.componentCount,
    componentsFormatted: siteStats.componentsFormatted,
    githubStars: siteStats.githubStars,
    githubStarsFormatted: siteStats.githubStarsFormatted,
    componentsHref: docsConfig.mainNav.find((item) => item.title === "Components")?.href ?? "/docs",
    // Component categories from the sidebar, without Getting Started and Contributing.
    categories: docsConfig.sidebarNav.flatMap((item) =>
      item.title === "Getting Started" || item.title === "Contributing"
        ? []
        : [
            {
              label: item.title,
              href: item.items?.[0]?.href ?? item.href ?? "/docs",
              count: item.items?.length ?? 0,
            },
          ],
    ),
  };
}
