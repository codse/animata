/**
 * The catalog has three groups, each a set of categories. A category's slug is the folder its
 * pages live in (/docs/{category}/{name}), so a group can change without changing any URL.
 */
export const componentGroups = [
  {
    slug: "components",
    title: "Components",
    description:
      "Animated React and Tailwind parts to build an interface from: buttons, inputs, cards, navigation, and more.",
  },
  {
    slug: "effects",
    title: "Effects",
    description:
      "Motion you wrap around text, images, and pages: text animations, image effects, backgrounds, and scroll.",
  },
  {
    slug: "sections",
    title: "Sections",
    description: "Page-width blocks for landing pages: heroes, features, bento grids, and pricing.",
  },
] as const;

export type ComponentGroupSlug = (typeof componentGroups)[number]["slug"];

/** Every category, with its label and group. Categories with no published pages stay hidden. */
export const componentCategories: Record<string, { title: string; group: ComponentGroupSlug }> = {
  button: { title: "Buttons", group: "components" },
  inputs: { title: "Inputs", group: "components" },
  card: { title: "Cards", group: "components" },
  widget: { title: "Widgets", group: "components" },
  graphs: { title: "Charts", group: "components" },
  list: { title: "Lists", group: "components" },
  navigation: { title: "Navigation", group: "components" },
  overlay: { title: "Overlays", group: "components" },
  loading: { title: "Loading", group: "components" },
  carousel: { title: "Carousels", group: "components" },
  text: { title: "Text animations", group: "effects" },
  image: { title: "Images", group: "effects" },
  background: { title: "Backgrounds", group: "effects" },
  scroll: { title: "Scroll", group: "effects" },
  cursor: { title: "Cursor", group: "effects" },
  motion: { title: "Motion", group: "effects" },
  hero: { title: "Heroes", group: "sections" },
  features: { title: "Features", group: "sections" },
  "bento-grid": { title: "Bento grids", group: "sections" },
  pricing: { title: "Pricing", group: "sections" },
  faq: { title: "FAQ", group: "sections" },
};

export const categoryLabels: Record<string, string> = Object.fromEntries(
  Object.entries(componentCategories).map(([slug, { title }]) => [slug, title]),
);

/**
 * Categories that were folded into others. Their pages redirect (public/_redirects); this map
 * keeps old gallery links such as /components?section=tabs pointing at the new category.
 */
export const renamedCategories: Record<string, string> = {
  accordion: "faq",
  container: "motion",
  fabs: "navigation",
  "feature-cards": "features",
  icon: "button",
  preloader: "loading",
  progress: "loading",
  section: "pricing",
  skeleton: "loading",
  tabs: "navigation",
};

function categoryTitle(slug: string) {
  return (
    categoryLabels[slug] ?? slug.replace(/-/g, " ").replace(/^\w/, (letter) => letter.toUpperCase())
  );
}

function groupOf(category: string) {
  const slug = componentCategories[category]?.group ?? "components";
  return componentGroups.find((group) => group.slug === slug) ?? componentGroups[0];
}

export function getComponentPlacement(doc: { slug: string }) {
  const category = doc.slug.match(/^\/docs\/([^/]+)\/[^/]+/)?.[1];
  if (!category) {
    throw new Error(`Missing or invalid component category: ${doc.slug}`);
  }
  const group = groupOf(category);
  return {
    collection: { slug: group.slug, title: group.title, description: group.description },
    section: { slug: category, title: categoryTitle(category) },
  };
}

/** Gallery filters from a URL, with old category names and mismatched groups corrected. */
export function resolveBrowseFilters(collection: string, section: string) {
  const category = renamedCategories[section] ?? section;
  if (!category || !componentCategories[category]) return { collection, section: category };
  return { collection: componentCategories[category].group, section: category };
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

/** One row per group, in catalog order; only categories with components get a row. */
export function getLibraryCollections(items: ClassifiedComponent[]): LibraryCollection[] {
  return componentGroups.flatMap((group) => {
    const inGroup = items.filter((item) => item.collection === group.slug);
    if (!inGroup.length) return [];
    const sections = [...new Set(inGroup.map((item) => item.section))]
      .map((slug) => {
        const matching = inGroup.filter((item) => item.section === slug);
        return {
          slug,
          title: categoryTitle(slug),
          href: getCollectionHref(group.slug, slug),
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
        slug: group.slug,
        title: group.title,
        description: group.description,
        href: getCollectionHref(group.slug),
        count: inGroup.length,
        sections,
      },
    ];
  });
}

/** Category index pages (/docs/text) open the gallery filtered to that category. */
export const legacyCategoryViews: Record<string, { collection: string; section?: string }> =
  Object.fromEntries(
    Object.entries(componentCategories).map(([slug, { group }]) => [
      slug,
      { collection: group, section: slug },
    ]),
  );
