import { docs as allDocs } from "#site/content";

import { DEFAULT_DEMO_HREF } from "@/app/demo/default-demo";
import { siteConfig } from "@/config/site";
import { componentCategories, getCollectionHref } from "@/lib/component-taxonomy";
import { hasPublishedCategoryItems } from "@/lib/docs";
import { publishedCategoryItemCount } from "@/lib/published-docs";
import type { MainNavItem, SidebarNavItem } from "@/types";

const defaultDemoHref = DEFAULT_DEMO_HREF;
const hiddenSections = new Set(siteConfig.docs.hiddenSections);
const extraSections = new Set(siteConfig.docs.extraSections);

interface DocsConfig {
  mainNav: MainNavItem[];
  sidebarNav: SidebarNavItem[];
}

const sortAlphabetically = (a: SidebarNavItem, b: SidebarNavItem) => {
  return (a.sortId ?? a.title).toLowerCase().localeCompare((b.sortId ?? b.title).toLowerCase());
};

const createLinks = (category: string) => {
  return allDocs
    .flatMap((doc) =>
      doc.slug.startsWith(`/docs/${category}`) && doc.published && doc.slug !== `/docs/${category}`
        ? [
            {
              title: doc.title,
              sortId: doc.title,
              href: doc.slug,
              ...(doc.pro ? { pro: true } : {}),
              items: [],
            },
          ]
        : [],
    )
    .sort(sortAlphabetically);
};

const sidebarNav: SidebarNavItem[] = [
  {
    title: "Getting Started",
    href: "/docs",
    items: [
      {
        title: "Introduction",
        href: "/docs",
        items: [],
      },
      {
        title: "Setup",
        href: "/docs/setup",
        items: [],
      },
      {
        title: "Guides",
        href: "/docs/guides/animated-react-buttons",
        items: [
          {
            title: "Animated React Buttons",
            href: "/docs/guides/animated-react-buttons",
            items: [],
          },
          {
            title: "Animated React Text Effects",
            href: "/docs/guides/animated-react-text-effects",
            items: [],
          },
        ],
      },
      {
        title: "Changelog",
        href: "/docs/changelog",
        items: [
          { title: "December 2026", href: "/docs/changelog/2026-12", items: [] },
          { title: "November 2026", href: "/docs/changelog/2026-11", items: [] },
          { title: "October 2026", href: "/docs/changelog/2026-10", items: [] },
          { title: "June 2026", href: "/docs/changelog/2026-06", items: [] },
          { title: "May 2026", href: "/docs/changelog/2026-05", items: [] },
          { title: "April 2026", href: "/docs/changelog/2026-04", items: [] },
          { title: "March 2026", href: "/docs/changelog/2026-03", items: [] },
          { title: "January 2026", href: "/docs/changelog/2026-01", items: [] },
          { title: "April 2025", href: "/docs/changelog/2025-04", items: [] },
          { title: "March 2025", href: "/docs/changelog/2025-03", items: [] },
          { title: "October 2024", href: "/docs/changelog/2024-10", items: [] },
          { title: "September 2024", href: "/docs/changelog/2024-09", items: [] },
          { title: "August 2024", href: "/docs/changelog/2024-08", items: [] },
          { title: "July 2024", href: "/docs/changelog/2024-07", items: [] },
          { title: "June 2024", href: "/docs/changelog/2024-06", items: [] },
        ],
      },
    ],
  },
  {
    title: "Contributing",
    href: "/docs/contributing",
    items: [
      {
        title: "Running locally",
        href: "/docs/contributing/running-locally",
        items: [],
      },
      {
        title: "Adding components",
        href: "/docs/contributing/components",
        items: [],
      },
      {
        title: "Component basics",
        href: "/docs/contributing/component-basics",
        items: [],
      },
      {
        title: "Changelog",
        href: "/docs/contributing/changelog",
        items: [],
      },
      {
        title: "Category glyph tiles",
        href: "/docs/contributing/category-glyphs",
        items: [],
      },
      {
        title: "Live demos",
        href: "/docs/contributing/demos",
        items: [],
      },
      {
        title: "Folder structure",
        href: "/docs/contributing/folder-structure",
        items: [],
      },
      {
        title: "Guidelines",
        href: "/docs/contributing/guidelines",
        items: [],
      },
      {
        title: "Best practices",
        href: "/docs/contributing/best-practices",
        items: [],
      },
    ],
  },
  ...siteConfig.docs.extraSections,
  ...Object.entries(componentCategories).map(([slug, { title, group }]) => ({
    title,
    label: `${publishedCategoryItemCount(slug)}`,
    href: getCollectionHref(group, slug),
    items: createLinks(slug),
  })),
]
  .filter((category) => !hiddenSections.has(category.title))
  // Configured sections always show; the published-docs check is for component categories.
  .filter((category) => extraSections.has(category) || hasPublishedCategoryItems(category))
  .sort((a, b) => {
    if (a.title === "Getting Started") {
      return -1;
    }
    if (b.title === "Getting Started") {
      return 1;
    }

    if (a.title === "Contributing") {
      return -1;
    }

    if (b.title === "Contributing") {
      return 1;
    }

    return a.title.localeCompare(b.title);
  });

export const docsConfig: DocsConfig = {
  mainNav: [
    {
      title: "Index",
      href: "/",
    },
    {
      title: "Components",
      href: "/components",
    },
    {
      title: "Demos",
      href: defaultDemoHref,
    },
    {
      title: "Changelog",
      href: "/docs/changelog",
    },
  ],
  sidebarNav,
};
