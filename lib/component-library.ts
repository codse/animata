import { getComponentCategories } from "@/lib/component-categories";
import { getComponentPlacement } from "@/lib/component-taxonomy";
import { getPublishedCategoryDocs, getPublishedDoc } from "@/lib/published-docs";

export type LibraryComponent = {
  title: string;
  description: string;
  href: string;
  category: string;
  categoryTitle: string;
  group: string;
  collection: string;
  section: string;
  story: string;
  date: string;
  featured: boolean;
};

const featuredOrder = [
  "/docs/card/card-stack",
  "/docs/tabs/gooey-tabs",
  "/docs/text/kinetic-center-build",
];

/** Read the same example named in the documentation; the modal predates story embeds. */
export function getDocStory(body: string, slug: string) {
  return (
    body.match(/<ComponentPreview\s+name=["']([^"']+)/)?.[1] ??
    (slug === "/docs/overlay/modal" ? "overlay-modal--primary" : "")
  );
}

export function getComponentLibrary(): LibraryComponent[] {
  return getComponentCategories()
    .flatMap((category) =>
      getPublishedCategoryDocs(category.slug).map((doc) => {
        const placement = getComponentPlacement(doc);
        return {
          title: doc.title,
          description: doc.description,
          href: doc.slug,
          category: category.slug,
          categoryTitle: placement.section.title,
          group: placement.collection.title,
          collection: placement.collection.slug,
          section: placement.section.slug,
          story: getDocStory(doc.body, doc.slug),
          date: doc.date ?? doc.dateModified,
          featured: featuredOrder.includes(doc.slug) || doc.featured,
        };
      }),
    )
    .sort((a, b) => {
      const aIndex = featuredOrder.indexOf(a.href);
      const bIndex = featuredOrder.indexOf(b.href);
      return (
        (aIndex < 0 ? Infinity : aIndex) - (bIndex < 0 ? Infinity : bIndex) ||
        Number(b.featured) - Number(a.featured) ||
        a.title.localeCompare(b.title)
      );
    });
}

/** One line per category for the gallery header, from each category page's description. */
export function getCategoryDescriptions(): Record<string, string> {
  return Object.fromEntries(
    getComponentCategories().flatMap((category) => {
      const description = getPublishedDoc(category.slug)?.description;
      return description ? [[category.slug, description]] : [];
    }),
  );
}
