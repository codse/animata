/** Browse components by their source category. Every category is a section of one collection. */
export const componentCollection = {
  slug: "components",
  title: "Components",
  description:
    "Animated React and Tailwind components. Open one to tune it live, then copy the code.",
} as const;

export const categoryLabels: Record<string, string> = {
  accordion: "Accordions",
  background: "Backgrounds",
  "bento-grid": "Bento grids",
  button: "Buttons",
  card: "Cards",
  carousel: "Carousels",
  container: "Containers",
  fabs: "Floating actions",
  "feature-cards": "Feature cards",
  graphs: "Charts",
  hero: "Heroes",
  icon: "Icons",
  image: "Images",
  layout: "Layout",
  list: "Lists",
  overlay: "Overlays",
  preloader: "Loaders",
  progress: "Progress",
  scroll: "Scroll",
  section: "Sections",
  skeleton: "Skeletons",
  tabs: "Tabs",
  text: "Text animations",
  widget: "Widgets",
};

function categoryTitle(slug: string) {
  return (
    categoryLabels[slug] ?? slug.replace(/-/g, " ").replace(/^\w/, (letter) => letter.toUpperCase())
  );
}

export function getComponentPlacement(doc: { slug: string }) {
  const category = doc.slug.match(/^\/docs\/([^/]+)\/[^/]+/)?.[1];
  if (!category) {
    throw new Error(`Missing or invalid component category: ${doc.slug}`);
  }
  return {
    collection: componentCollection,
    section: { slug: category, title: categoryTitle(category) },
  };
}

export function getCollectionHref(collection?: string, section?: string, base = "/components") {
  const params = new URLSearchParams();
  if (collection) params.set("collection", collection);
  if (collection && section) params.set("section", section);
  return params.size ? `${base}?${params}` : base;
}

type ClassifiedComponent = {
  href: string;
  title: string;
  collection: string;
  section: string;
};
export type LibrarySection = {
  slug: string;
  title: string;
  href: string;
  count: number;
  items: { title: string; href: string }[];
};
export type LibraryCollection = {
  slug: string;
  title: string;
  description: string;
  href: string;
  count: number;
  sections: LibrarySection[];
};

/** Only categories with components get a navigation row. */
export function getLibraryCollections(items: ClassifiedComponent[]): LibraryCollection[] {
  if (!items.length) return [];
  const sections = [...new Set(items.map((item) => item.section))]
    .map((slug) => {
      const matching = items.filter((item) => item.section === slug);
      return {
        slug,
        title: categoryTitle(slug),
        href: getCollectionHref(componentCollection.slug, slug),
        count: matching.length,
        // A to Z, so the sidebar list and Back and Next share one order.
        items: matching
          .map(({ title, href }) => ({ title, href }))
          .sort((a, b) => a.title.localeCompare(b.title)),
      };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
  return [
    {
      ...componentCollection,
      href: getCollectionHref(componentCollection.slug),
      count: items.length,
      sections,
    },
  ];
}

/** Category index pages (/docs/text) open the gallery filtered to that category. */
export const legacyCategoryViews: Record<string, { collection: string; section?: string }> =
  Object.fromEntries(
    Object.keys(categoryLabels).map((slug) => [
      slug,
      { collection: componentCollection.slug, section: slug },
    ]),
  );
