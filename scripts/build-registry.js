import fs from "node:fs";
import path from "node:path";
import {
  collectComponentFiles,
  extractBlocks,
  isProPage,
  parseFrontmatter,
} from "../lib/component-files.mjs";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "content", "docs");
const OUT_DIR = path.join(ROOT, "public", "r");
// Pro items never go in public/: the Pro release uploads this folder to the gated registry.
const PRO_OUT_DIR = path.join(ROOT, "pro", "registry");
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://animata.design").replace(/\/$/, "");

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const INSTALLED_VERSIONS = { ...pkg.dependencies, ...pkg.devDependencies };

const SKIP_FILES = new Set(["index.mdx", "setup.mdx", "changelog.mdx"]);
const SKIP_DIRS = new Set(["contributing"]);

function pinVersion(name) {
  const version = INSTALLED_VERSIONS[name];
  return version ? `${name}@${version}` : name;
}

function walkMdx(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walkMdx(full, acc);
    } else if (entry.isFile() && entry.name.endsWith(".mdx")) {
      if (SKIP_FILES.has(entry.name)) continue;
      acc.push(full);
    }
  }
  return acc;
}

function parseCssBlocks(css) {
  const state = { pos: 0, src: css };

  function skipWs() {
    while (state.pos < state.src.length && /\s/.test(state.src[state.pos])) state.pos++;
  }

  function readHead() {
    const start = state.pos;
    while (
      state.pos < state.src.length &&
      state.src[state.pos] !== "{" &&
      state.src[state.pos] !== ";" &&
      state.src[state.pos] !== "}"
    ) {
      state.pos++;
    }
    return state.src.slice(start, state.pos).trim();
  }

  // shadcn's `css` field takes nested objects; `@apply x y` becomes `{ "@apply x y": {} }`.
  // Declarations outside any rule (e.g. a doc snippet of Tailwind classes) are not CSS: skip them.
  function addDeclaration(body, head, depth) {
    if (depth === 0) return;
    if (head.startsWith("@")) {
      body[head] = {};
      return;
    }
    const colon = head.indexOf(":");
    if (colon !== -1) body[head.slice(0, colon).trim()] = head.slice(colon + 1).trim();
  }

  function parseBody(depth = 0) {
    const body = {};
    while (state.pos < state.src.length) {
      skipWs();
      if (state.pos >= state.src.length || state.src[state.pos] === "}") break;
      const head = readHead();
      const ch = state.src[state.pos];
      if (ch === "{") {
        state.pos++;
        body[head] = parseBody(depth + 1);
        if (state.src[state.pos] === "}") state.pos++;
      } else if (ch === ";") {
        addDeclaration(body, head, depth);
        state.pos++;
      } else if (head) {
        addDeclaration(body, head, depth);
        if (depth === 0 && state.pos < state.src.length) continue;
        break;
      } else {
        break;
      }
    }
    return body;
  }

  return parseBody();
}

function extractCssAndVars(src) {
  const blocks = extractBlocks(src, "css");
  const css = {};
  const themeVars = {};
  for (const block of blocks) {
    const parsed = parseCssBlocks(block.body);
    for (const [selector, value] of Object.entries(parsed)) {
      if (selector === "@theme" && typeof value === "object" && value !== null) {
        Object.assign(themeVars, value);
      } else {
        css[selector] = value;
      }
    }
  }
  return {
    css: Object.keys(css).length ? css : undefined,
    cssVars: Object.keys(themeVars).length ? { theme: themeVars } : undefined,
  };
}

function toRegistryItemName(category, name) {
  return `${category}-${name}`;
}

function toTitle(frontmatterTitle, name) {
  if (frontmatterTitle) return frontmatterTitle;
  return name
    .split("-")
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function buildItem(mdxPath) {
  const rel = path.relative(DOCS_DIR, mdxPath);
  const parts = rel.split(path.sep);
  if (parts.length < 2) return null;
  const docCategory = parts[0];
  const name = parts[parts.length - 1].replace(/\.mdx$/, "");

  const src = fs.readFileSync(mdxPath, "utf8");
  const frontmatter = parseFrontmatter(src);
  if (frontmatter.published === "false") return null;

  const collected = collectComponentFiles({ root: ROOT, category: docCategory, name });
  if ("error" in collected) {
    console.warn(`  skip: ${collected.error} (${rel})`);
    return null;
  }

  if (collected.unresolved.length) {
    throw new Error(`${rel}: imports that cannot be bundled: ${collected.unresolved.join(", ")}`);
  }

  // No `target`: the shadcn CLI then places each file under the project's own aliases (including
  // `src/` layouts), keeping the nested animata/<category>/ folders.
  const files = collected.files.map(({ kind, target, installContent }) => ({
    path: target,
    type: kind === "hook" ? "registry:hook" : "registry:component",
    content: installContent,
  }));
  const dependencies = collected.packageDependencies;
  const registryDependencies = new Set(collected.uiDependencies);
  for (const dep of collected.componentDependencies) {
    // A Pro dependency lives only in the gated registry, so it is named by its namespace there.
    const depDoc = path.join(ROOT, "content", "docs", `${dep}.mdx`);
    const [depCategory, depName] = dep.split("/");
    const depPro =
      fs.existsSync(depDoc) &&
      isProPage(ROOT, depCategory, depName, parseFrontmatter(fs.readFileSync(depDoc, "utf8")));
    registryDependencies.add(
      depPro ? `@animata-pro/${dep.replace("/", "-")}` : `${SITE_URL}/r/${dep}.json`,
    );
  }

  const { css, cssVars } = extractCssAndVars(src);

  const item = {
    $schema: "https://ui.shadcn.com/schema/registry-item.json",
    name: toRegistryItemName(docCategory, name),
    type: "registry:component",
    title: toTitle(frontmatter.title, name),
    description: frontmatter.description || "",
    categories: [docCategory],
    dependencies: [...dependencies].map(pinVersion).sort(),
    registryDependencies: [...registryDependencies].sort(),
    files,
  };
  if (frontmatter.author) item.author = frontmatter.author;
  if (cssVars) item.cssVars = cssVars;
  if (css) item.css = css;

  return {
    category: docCategory,
    name,
    item,
    pro: isProPage(ROOT, docCategory, name, frontmatter),
  };
}

function main() {
  for (const dir of [OUT_DIR, PRO_OUT_DIR]) {
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const mdxFiles = walkMdx(DOCS_DIR);
  let written = 0;
  let skipped = 0;
  let proWritten = 0;

  for (const mdxPath of mdxFiles) {
    const built = buildItem(mdxPath);
    if (!built) {
      skipped++;
      continue;
    }
    const { category, name, item, pro } = built;
    if (pro) {
      // One flat namespace, as the shadcn CLI asks for it: @animata-pro/<category>-<name>.
      fs.mkdirSync(PRO_OUT_DIR, { recursive: true });
      fs.writeFileSync(
        path.join(PRO_OUT_DIR, `${item.name}.json`),
        `${JSON.stringify(item, null, 2)}\n`,
      );
      proWritten++;
      continue;
    }
    const outDir = path.join(OUT_DIR, category);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, `${name}.json`), `${JSON.stringify(item, null, 2)}\n`);
    written++;
  }

  console.log(`registry: generated ${written} items, skipped ${skipped} (no source / unpublished)`);
  if (proWritten) console.log(`registry: ${proWritten} Pro items in pro/registry (not public)`);
}

main();
