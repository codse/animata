import { getComponentCategories } from "@/lib/component-categories";
import { getComponentLibrary } from "@/lib/component-library";
import { getCollectionHref } from "@/lib/component-taxonomy";

export type ChromeItem = {
  title: string;
  href: string;
  category: string;
  categoryTitle: string;
  categoryHref: string;
  collectionTitle: string;
  collectionHref: string;
};

/** Every component page in sidebar order, so Back and Next cross into the next category. */
export function getComponentChrome(): ChromeItem[] {
  const library = getComponentLibrary().filter((item) => item.story);
  return getComponentCategories().flatMap((category) =>
    library
      .filter((item) => item.category === category.slug)
      .map((item) => ({
        title: item.title,
        href: item.href,
        category: item.category,
        categoryTitle: item.categoryTitle,
        categoryHref: getCollectionHref(item.collection, item.section),
        collectionTitle: item.group,
        collectionHref: getCollectionHref(item.collection),
      })),
  );
}
