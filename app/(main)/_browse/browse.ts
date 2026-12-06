import type { Metadata } from "next";
import {
  type ComponentGroupSlug,
  categoryAtPath,
  componentCategories,
  componentGroups,
  getCollectionHref,
} from "@/lib/component-taxonomy";
import { buildCategoryMetadata, createPageMetadata, ogImageFor } from "@/lib/metadata";
import { getPublishedDoc, publishedCategoryItemCount } from "@/lib/published-docs";

export type CategoryParams = Promise<{ category: string }>;

/** The categories a group shows, as path segments: only those with published components. */
export function categoryParams(group: ComponentGroupSlug) {
  return Object.entries(componentCategories).flatMap(([slug, category]) =>
    category.group === group && publishedCategoryItemCount(slug) > 0
      ? [{ category: category.path }]
      : [],
  );
}

export function groupMetadata(group: ComponentGroupSlug): Metadata {
  const { title, description, href } = componentGroups.find((item) => item.slug === group)!;
  return createPageMetadata({
    title: { absolute: `Animated React ${title} (Tailwind CSS) | Animata` },
    description: `${description} Free to copy into any React or Next.js project. MIT licensed.`,
    path: href,
    ogImage: ogImageFor(href),
  });
}

export async function categoryMetadata(
  group: ComponentGroupSlug,
  params: CategoryParams,
): Promise<Metadata> {
  const slug = categoryAtPath(group, (await params).category);
  const doc = slug ? getPublishedDoc(slug) : null;
  if (!slug || !doc) return {};
  return buildCategoryMetadata(doc, getCollectionHref(group, slug));
}
