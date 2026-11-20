import componentDates from "@/config/component-dates.json";
import { getComponentCategories } from "@/lib/component-categories";
import { getComponentPlacement } from "@/lib/component-taxonomy";
import { getPublishedCategoryDocs } from "@/lib/published-docs";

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
  /** The day the component was added, for the Newest sort. */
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

const byNewest = (a: LibraryComponent, b: LibraryComponent) =>
  b.date.localeCompare(a.date) || a.title.localeCompare(b.title);

/**
 * The Featured order: the hand-picked components first, then one component from each category
 * in turn, newest first, so the first screens show the range of the library rather than one
 * category or the start of the alphabet.
 */
function featuredSort(items: LibraryComponent[]) {
  const picked = featuredOrder.flatMap((href) => items.filter((item) => item.href === href));
  const rest = items
    .filter((item) => !featuredOrder.includes(item.href))
    .sort((a, b) => Number(b.featured) - Number(a.featured) || byNewest(a, b));
  const sections = new Map<string, LibraryComponent[]>();
  for (const item of rest)
    sections.set(item.section, [...(sections.get(item.section) ?? []), item]);
  const queues = [...sections.values()];
  const mixed: LibraryComponent[] = [];
  for (let round = 0; mixed.length < rest.length; round++) {
    for (const queue of queues) if (queue[round]) mixed.push(queue[round]);
  }
  return [...picked, ...mixed];
}

export function getComponentLibrary(): LibraryComponent[] {
  return featuredSort(
    getComponentCategories().flatMap((category) =>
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
          // Missing from the map means it was added after the last sync: newest of all.
          date:
            (componentDates as Record<string, string>)[doc.slug] ?? doc.dateModified.slice(0, 10),
          featured: featuredOrder.includes(doc.slug) || doc.featured,
        };
      }),
    ),
  );
}
