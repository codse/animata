import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DOCS_MD_DIR = path.join(ROOT, "public", "docs");
const PUBLIC_DIR = path.join(ROOT, "public");
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://animata.design").replace(/\/$/, "");

// Components, then effects, then sections: the same groups as the site.
const CATEGORY_ORDER = [
  { slug: "button", title: "Buttons" },
  { slug: "inputs", title: "Inputs" },
  { slug: "card", title: "Cards" },
  { slug: "widget", title: "Widgets" },
  { slug: "graphs", title: "Charts" },
  { slug: "list", title: "Lists" },
  { slug: "navigation", title: "Navigation" },
  { slug: "overlay", title: "Overlays" },
  { slug: "scheduling", title: "Scheduling" },
  { slug: "loading", title: "Loading" },
  { slug: "carousel", title: "Carousels" },
  { slug: "text", title: "Text animations" },
  { slug: "image", title: "Images" },
  { slug: "background", title: "Backgrounds" },
  { slug: "scroll", title: "Scroll" },
  { slug: "cursor", title: "Cursor" },
  { slug: "motion", title: "Motion" },
  { slug: "hero", title: "Heroes" },
  { slug: "features", title: "Features" },
  { slug: "bento-grid", title: "Bento grids" },
  { slug: "pricing", title: "Pricing" },
  { slug: "faq", title: "FAQ" },
];

function collectDocs() {
  const byCategory = new Map();
  if (!fs.existsSync(DOCS_MD_DIR)) return byCategory;
  for (const categoryEntry of fs.readdirSync(DOCS_MD_DIR, { withFileTypes: true })) {
    if (!categoryEntry.isDirectory()) continue;
    const categoryDir = path.join(DOCS_MD_DIR, categoryEntry.name);
    const items = [];
    for (const file of fs.readdirSync(categoryDir)) {
      if (!file.endsWith(".md")) continue;
      const name = file.replace(/\.md$/, "");
      const content = fs.readFileSync(path.join(categoryDir, file), "utf8");
      const titleMatch = content.match(/^# (.+)$/m);
      const descMatch = content.match(/^> (.+)$/m);
      items.push({
        name,
        title: titleMatch ? titleMatch[1].trim() : name,
        description: descMatch ? descMatch[1].trim() : "",
        url: `${SITE_URL}/docs/${categoryEntry.name}/${name}.md`,
        docUrl: `${SITE_URL}/docs/${categoryEntry.name}/${name}`,
        pro: content.includes("**Registry**: `@animata-pro/"),
        content,
      });
    }
    items.sort((a, b) => a.title.localeCompare(b.title));
    byCategory.set(categoryEntry.name, items);
  }
  return byCategory;
}

/** Categories with installable components: known ones in display order, then any new ones. */
function orderedCategories(catalog) {
  const present = new Set(catalog.components.map((component) => component.category));
  const known = CATEGORY_ORDER.filter(({ slug }) => present.has(slug));
  const extra = [...present]
    .filter((slug) => !CATEGORY_ORDER.some((category) => category.slug === slug))
    .sort()
    .map((slug) => ({ slug, title: categoryTitle(slug) }));
  return [...known, ...extra];
}

function buildIndex(byCategory, catalog) {
  const lines = [
    "# Animata",
    "",
    "> Hand-crafted, animated React components built with Tailwind CSS v4 — free and open source. Install any component with the shadcn CLI or copy/paste the source.",
    "",
    `Animata is a library of ${catalog.components.length} production-ready animated UI primitives: buttons, cards, widgets, backgrounds, text effects, hero sections, and more. Every component ships with source code, install instructions, and a live preview.`,
    "",
    `- Home: ${SITE_URL}`,
    `- Docs: ${SITE_URL}/docs`,
    `- GitHub: https://github.com/codse/animata`,
    `- Registry (shadcn CLI): ${SITE_URL}/r/{category}/{component}.json`,
    "",
    `Install any component with: \`pnpm dlx shadcn@latest add ${SITE_URL}/r/{category}/{component}.json\``,
    "",
    "## Guides & comparisons",
    "",
    `- [Top Animated React Buttons (2026)](${SITE_URL}/docs/guides/animated-react-buttons)`,
    `- [Top Animated React Text Effects (2026)](${SITE_URL}/docs/guides/animated-react-text-effects)`,
    `- [How to build a booking app in React: 6 examples](${SITE_URL}/blog/build-a-booking-app-in-react)`,
    `- [React calendar components compared: 8 libraries, tested](${SITE_URL}/blog/react-calendar-components-compared)`,
    `- [Aceternity UI vs Magic UI vs Animata](${SITE_URL}/blog/aceternity-ui-vs-magic-ui-vs-animata)`,
    "",
  ];

  for (const { slug, title } of orderedCategories(catalog)) {
    const items = byCategory.get(slug);
    if (!items || items.length === 0) continue;
    lines.push(`## ${title}`);
    lines.push("");
    for (const item of items) {
      const desc = item.description ? `: ${item.description}` : "";
      const pro = item.pro ? " (Animata Pro: install needs a token)" : "";
      lines.push(`- [${item.title}](${item.url})${pro}${desc}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function buildFull(byCategory, catalog, index) {
  const parts = [index, "", "---", ""];
  for (const { slug, title } of orderedCategories(catalog)) {
    const items = byCategory.get(slug);
    if (!items || items.length === 0) continue;
    parts.push(`# ${title}`, "");
    for (const item of items) {
      parts.push(item.content.trim(), "", "---", "");
    }
  }
  return parts.join("\n");
}

function categoryTitle(slug) {
  return (
    CATEGORY_ORDER.find((category) => category.slug === slug)?.title ??
    slug.replace(/-/g, " ").replace(/^./, (letter) => letter.toUpperCase())
  );
}

/** Every doc that has an installable registry item; sets the counts and category order. */
function buildCatalog(byCategory) {
  const components = [];
  for (const [category, items] of byCategory) {
    for (const item of items) {
      const slug = `${category}/${item.name}`;
      if (!fs.existsSync(path.join(PUBLIC_DIR, "r", `${slug}.json`))) continue;
      components.push({
        slug,
        category,
        categoryTitle: categoryTitle(category),
        title: item.title,
        description: item.description,
        docs: item.docUrl,
        markdown: item.url,
        registry: `${SITE_URL}/r/${slug}.json`,
      });
    }
  }
  components.sort((a, b) => a.slug.localeCompare(b.slug));
  return { site: SITE_URL, components };
}

function main() {
  const byCategory = collectDocs();
  const catalog = buildCatalog(byCategory);
  const index = buildIndex(byCategory, catalog);
  const full = buildFull(byCategory, catalog, index);

  fs.writeFileSync(path.join(PUBLIC_DIR, "llms.txt"), `${index}\n`);
  fs.writeFileSync(path.join(PUBLIC_DIR, "llms-full.txt"), `${full}\n`);

  const indexKb = (Buffer.byteLength(index) / 1024).toFixed(1);
  const fullKb = (Buffer.byteLength(full) / 1024).toFixed(1);
  console.log(`llms: wrote llms.txt (${indexKb} KB) and llms-full.txt (${fullKb} KB)`);
}

main();
