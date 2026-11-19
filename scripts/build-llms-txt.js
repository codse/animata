import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DOCS_MD_DIR = path.join(ROOT, "public", "docs");
const PUBLIC_DIR = path.join(ROOT, "public");
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://animata.design").replace(/\/$/, "");

const CATEGORY_ORDER = [
  { slug: "text", title: "Text" },
  { slug: "background", title: "Background" },
  { slug: "image", title: "Image" },
  { slug: "list", title: "List" },
  { slug: "container", title: "Container" },
  { slug: "accordion", title: "Accordion" },
  { slug: "card", title: "Card" },
  { slug: "tabs", title: "Tabs" },
  { slug: "section", title: "Section" },
  { slug: "icon", title: "Icon" },
  { slug: "preloader", title: "PreLoader" },
  { slug: "progress", title: "Progress" },
  { slug: "graphs", title: "Graphs & Charts" },
  { slug: "overlay", title: "Overlay" },
  { slug: "button", title: "Button" },
  { slug: "widget", title: "Widget" },
  { slug: "bento-grid", title: "Bento Grid" },
  { slug: "hero", title: "Hero" },
  { slug: "carousel", title: "Carousel" },
  { slug: "skeleton", title: "Skeleton" },
  { slug: "feature-cards", title: "Feature Cards" },
  { slug: "fabs", title: "Floating Action Buttons" },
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
    `MCP server (Streamable HTTP, free, no key): ${SITE_URL}/api/mcp. Setup for Claude Code, Cursor, VS Code, Codex and Windsurf: ${SITE_URL}/docs/ai`,
    "",
    "## Guides & comparisons",
    "",
    `- [Top Animated React Buttons (2026)](${SITE_URL}/docs/guides/animated-react-buttons)`,
    `- [Top Animated React Text Effects (2026)](${SITE_URL}/docs/guides/animated-react-text-effects)`,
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
      lines.push(`- [${item.title}](${item.url})${desc}`);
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

/** The index the MCP server searches: every doc that has an installable registry item. */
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
  fs.mkdirSync(path.join(PUBLIC_DIR, "r"), { recursive: true });
  fs.writeFileSync(path.join(PUBLIC_DIR, "r", "catalog.json"), `${JSON.stringify(catalog)}\n`);
  console.log(`catalog: wrote ${catalog.components.length} components to public/r/catalog.json`);

  const indexKb = (Buffer.byteLength(index) / 1024).toFixed(1);
  const fullKb = (Buffer.byteLength(full) / 1024).toFixed(1);
  console.log(`llms: wrote llms.txt (${indexKb} KB) and llms-full.txt (${fullKb} KB)`);
}

main();
