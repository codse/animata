import fs from "node:fs";
import path from "node:path";
import {
  collectComponentFiles,
  extractSourceFileRefs,
  parseFrontmatter,
} from "../lib/component-files.mjs";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "content", "docs");
const OUT_DIR = path.join(ROOT, "public", "r");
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

function extractBlocks(src, lang) {
  const blocks = [];
  // Single-line fences: ```lang <body>``` — opening and closing on the same line.
  // Must be tried first so the multi-line regex can't consume ``` as part of a body.
  const singleRe = new RegExp(`\`\`\`${lang}[ \\t]+([^\\n\`]*?)\\s*\`\`\``, "g");
  for (const m of src.matchAll(singleRe)) {
    blocks.push({ meta: "", body: m[1] });
  }
  // Multi-line fences: ```lang<meta>\n<body>```
  const multiRe = new RegExp(`\`\`\`${lang}([^\\n]*)\\n([\\s\\S]*?)\`\`\``, "g");
  for (const m of src.matchAll(multiRe)) {
    blocks.push({ meta: m[1].trim(), body: m[2] });
  }
  return blocks;
}

function extractNpmDependencies(src) {
  const bash = extractBlocks(src, "bash");
  const deps = new Set();
  for (const block of bash) {
    for (const line of block.body.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("npm install ")) continue;
      for (const token of trimmed.slice("npm install ".length).split(/\s+/)) {
        if (token && !token.startsWith("-")) deps.add(token);
      }
    }
  }
  return [...deps];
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

  function parseBody() {
    const body = {};
    while (state.pos < state.src.length) {
      skipWs();
      if (state.pos >= state.src.length || state.src[state.pos] === "}") break;
      const head = readHead();
      const ch = state.src[state.pos];
      if (ch === "{") {
        state.pos++;
        body[head] = parseBody();
        if (state.src[state.pos] === "}") state.pos++;
      } else if (ch === ";") {
        const colon = head.indexOf(":");
        if (colon !== -1) body[head.slice(0, colon).trim()] = head.slice(colon + 1).trim();
        state.pos++;
      } else if (head) {
        const colon = head.indexOf(":");
        if (colon !== -1) body[head.slice(0, colon).trim()] = head.slice(colon + 1).trim();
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

/** Co-located helpers (e.g. tabs/shared) resolve with ./shared after shadcn install. */
function rewriteCoLocatedAnimataImports(content, fileRef) {
  const dir = path.posix.dirname(fileRef);
  return content.replace(/from (["'])@\/animata\/([^"']+)\1/g, (match, quote, sub) => {
    const importDir = path.posix.dirname(`animata/${sub}`);
    if (importDir !== dir) return match;
    return `from ${quote}./${path.posix.basename(sub)}${quote}`;
  });
}

function registryFileEntry(ref, content) {
  const installPath = ref.startsWith("components/") ? ref : `components/${ref}`;
  const rewriteRef = ref.startsWith("components/") ? ref.slice("components/".length) : ref;
  return {
    path: installPath,
    type: "registry:component",
    target: `~/${installPath}`,
    content: rewriteCoLocatedAnimataImports(content, rewriteRef),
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

  const collected = collectComponentFiles({ root: ROOT, mdxSource: src, name });
  if ("error" in collected) {
    console.warn(`  skip: ${collected.error} (${rel})`);
    return null;
  }

  // The manual steps must list every file the CLI installs, or a copied component won't compile.
  const listed = new Set(extractSourceFileRefs(src));
  for (const { ref } of collected.files) {
    if (!listed.has(ref)) console.warn(`  ${rel}: Installation does not list ${ref}`);
  }

  const files = collected.files.map(({ ref, kind, content }) =>
    kind === "hook"
      ? { path: ref, type: "registry:hook", target: `~/${ref}`, content }
      : registryFileEntry(ref, content),
  );
  const dependencies = new Set(extractNpmDependencies(src));
  const registryDependencies = new Set(collected.uiDependencies);
  for (const dep of collected.componentDependencies) {
    registryDependencies.add(`${SITE_URL}/r/${dep}.json`);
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

  return { category: docCategory, name, item };
}

function main() {
  if (fs.existsSync(OUT_DIR)) {
    fs.rmSync(OUT_DIR, { recursive: true, force: true });
  }
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const mdxFiles = walkMdx(DOCS_DIR);
  let written = 0;
  let skipped = 0;

  for (const mdxPath of mdxFiles) {
    const built = buildItem(mdxPath);
    if (!built) {
      skipped++;
      continue;
    }
    const { category, name, item } = built;
    const outDir = path.join(OUT_DIR, category);
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, `${name}.json`), `${JSON.stringify(item, null, 2)}\n`);
    written++;
  }

  console.log(`registry: generated ${written} items, skipped ${skipped} (no source / unpublished)`);
}

main();
