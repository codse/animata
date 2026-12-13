import type { docs as allDocs } from "#site/content";

import { getPublishedDocs } from "@/lib/published-docs";

const NON_COMPONENT_SECTIONS = new Set(["contributing", "changelog"]);

function isPublishedComponentDoc(doc: (typeof allDocs)[number]) {
  if (!doc.published) return false;
  // The count backs "free and open source" claims, so Pro components stay out of it.
  if (doc.pro) return false;
  if (doc.slug === "/docs" || doc.slug === "/docs/setup") return false;

  const parts = doc.slugAsParams.split("/");
  if (NON_COMPONENT_SECTIONS.has(parts[0] ?? "")) return false;

  // Category index pages are single-segment (e.g. "button").
  return parts.length >= 2;
}

const publishedComponentCount = getPublishedDocs().filter(isPublishedComponentDoc).length;

function formatStatPlus(value: number) {
  return `${value.toLocaleString("en-US")}+`;
}

export const siteStats = {
  componentCount: publishedComponentCount,
  componentsFormatted: formatStatPlus(publishedComponentCount),
} as const;
