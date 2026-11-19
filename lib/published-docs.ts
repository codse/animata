import { docs as allDocs } from "#site/content";
import { categoryLabels } from "@/lib/component-taxonomy";

export type PublishedDoc = (typeof allDocs)[number];

export function getPublishedDocs(): PublishedDoc[] {
  return allDocs.filter((doc) => doc.published);
}

export function getPublishedDoc(slugAsParams: string): PublishedDoc | null {
  const doc = allDocs.find((item) => item.slugAsParams === slugAsParams);
  if (!doc?.published) return null;
  return doc;
}

export function getPublishedCategoryDocs(categorySlug: string): PublishedDoc[] {
  return allDocs
    .filter((doc) => doc.published && doc.slug.startsWith(`/docs/${categorySlug}/`))
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function publishedCategoryItemCount(categorySlug: string): number {
  return getPublishedCategoryDocs(categorySlug).length;
}

export function isCategoryIndexDoc(doc: PublishedDoc) {
  return Object.hasOwn(categoryLabels, doc.slugAsParams);
}

/** A component page lives one level under a component category, such as text/bottom-up-letters. */
export function isComponentDoc(doc: PublishedDoc) {
  const [category, name] = doc.slugAsParams.split("/");
  return Boolean(name) && Object.hasOwn(categoryLabels, category);
}
