import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ComponentGallery } from "@/components/component-gallery";
import { getComponentLibrary } from "@/lib/component-library";
import {
  type ComponentGroupSlug,
  categoryAtPath,
  componentCategories,
  componentGroups,
  getCollectionHref,
  getLibraryCollections,
} from "@/lib/component-taxonomy";
import { buildCategoryMetadata, createPageMetadata } from "@/lib/metadata";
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

/** The gallery for a group, or for one of its categories. */
export function BrowsePage({ group, category }: { group: ComponentGroupSlug; category?: string }) {
  if (category !== undefined && !categoryParams(group).some((item) => item.category === category))
    notFound();
  const items = getComponentLibrary();
  return (
    <Suspense>
      <ComponentGallery
        items={items}
        collections={getLibraryCollections(items)}
        collectionPage={{
          collection: group,
          section: category === undefined ? undefined : categoryAtPath(group, category),
        }}
      />
    </Suspense>
  );
}
