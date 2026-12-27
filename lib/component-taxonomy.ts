/**
 * The catalog has three groups, each a set of categories. Browsing uses paths: a group at its
 * href (/effects), a category under it (/effects/backgrounds). A category's slug is the folder
 * its component pages live in (/docs/{category}/{name}), which stays put when it changes group.
 * /components is the whole library, so the Components group has no page of its own.
 */
export const componentGroups = [
  {
    slug: "components",
    href: "/components",
    title: "Components",
    description:
      "Animated React and Tailwind parts to build an interface from: buttons, inputs, cards, navigation, and more.",
  },
  {
    slug: "effects",
    href: "/effects",
    title: "Effects",
    description:
      "Motion you wrap around text, images, and pages: text animations, image effects, backgrounds, and scroll.",
  },
  {
    slug: "sections",
    href: "/sections",
    title: "Sections",
    description: "Page-width blocks for landing pages: heroes, features, bento grids, and pricing.",
  },
] as const;

export type ComponentGroupSlug = (typeof componentGroups)[number]["slug"];

/**
 * Every category, with its label, group, and the path segment it browses at. Categories with no
 * published pages stay hidden.
 */
export const componentCategories: Record<
  string,
  {
    title: string;
    group: ComponentGroupSlug;
    path: string;
    /** `false` for working screens, so titles and share cards don't call them animated. */
    animated?: false;
  }
> = {
  button: { title: "Buttons", group: "components", path: "buttons" },
  inputs: { title: "Inputs", group: "components", path: "inputs" },
  card: { title: "Cards", group: "components", path: "cards" },
  widget: { title: "Widgets", group: "components", path: "widgets" },
  graphs: { title: "Charts", group: "components", path: "charts" },
  list: { title: "Lists", group: "components", path: "lists" },
  navigation: { title: "Navigation", group: "components", path: "navigation" },
  overlay: { title: "Overlays", group: "components", path: "overlays" },
  scheduling: { title: "Scheduling", group: "components", path: "scheduling", animated: false },
  loading: { title: "Loading", group: "components", path: "loading" },
  carousel: { title: "Carousels", group: "components", path: "carousels" },
  text: { title: "Text animations", group: "effects", path: "text" },
  image: { title: "Images", group: "effects", path: "images" },
  background: { title: "Backgrounds", group: "effects", path: "backgrounds" },
  scroll: { title: "Scroll", group: "effects", path: "scroll" },
  cursor: { title: "Cursor", group: "effects", path: "cursor" },
  motion: { title: "Motion", group: "effects", path: "motion" },
  hero: { title: "Heroes", group: "sections", path: "heroes" },
  features: { title: "Features", group: "sections", path: "features" },
  "bento-grid": { title: "Bento grids", group: "sections", path: "bento-grids" },
  pricing: { title: "Pricing", group: "sections", path: "pricing" },
  faq: { title: "FAQ", group: "sections", path: "faq" },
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

function groupHref(collection?: string) {
  return componentGroups.find((group) => group.slug === collection)?.href ?? "/components";
}

/** Where a group or category browses: /effects, /effects/backgrounds, or /components for all. */
export function getCollectionHref(collection?: string, section?: string) {
  const category = section ? componentCategories[section] : undefined;
  if (category) return `${groupHref(category.group)}/${category.path}`;
  return groupHref(collection);
}

type ClassifiedComponent = {
  href: string;
  title: string;
  collection: string;
  section: string;
  /** The day it was added, so the sidebar can mark what is new since a visitor's last visit. */
  date?: string;
  /** The example the gallery films, so the sidebar can show its recording on hover. */
  story?: string;
  pro?: true;
};
export type LibrarySection = {
  slug: string;
  title: string;
  href: string;
  count: number;
  items: { title: string; href: string; date?: string; story?: string; pro?: true }[];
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
            .map(({ title, href, date, story, pro }) => ({
              title,
              href,
              ...(date ? { date } : {}),
              ...(story ? { story } : {}),
              ...(pro ? { pro } : {}),
            }))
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

/** The browse view each path shows; /components itself shows everything. */
export const browseViews: Record<string, { collection: string; section?: string }> =
  Object.fromEntries([
    ...componentGroups
      .filter((group) => group.href !== "/components")
      .map((group) => [group.href, { collection: group.slug }]),
    ...Object.entries(componentCategories).map(([slug, { group }]) => [
      getCollectionHref(group, slug),
      { collection: group, section: slug },
    ]),
  ]);

/** The category a group's path segment names, such as "backgrounds" in /effects/backgrounds. */
export function categoryAtPath(group: ComponentGroupSlug, path: string) {
  return Object.entries(componentCategories).find(
    ([, category]) => category.group === group && category.path === path,
  )?.[0];
}
