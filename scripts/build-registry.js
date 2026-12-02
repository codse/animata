import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DOCS_DIR = path.join(ROOT, "content", "docs");
const HOOKS_DIR = path.join(ROOT, "hooks");
const OUT_DIR = path.join(ROOT, "public", "r");
const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://animata.design").replace(/\/$/, "");

const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
const INSTALLED_VERSIONS = { ...pkg.dependencies, ...pkg.devDependencies };

/** Provided by the host app; never added as install dependencies. */
const HOST_PACKAGES = new Set(["react", "react-dom", "next"]);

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

function parseFrontmatter(src) {
  const normalized = src.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  const out = {};
  for (const line of match[1].split("\n")) {
    const eq = line.indexOf(":");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (value.startsWith("[") && value.endsWith("]")) {
      value = value
        .slice(1, -1)
        .split(",")
        .map((s) => s.trim().replace(/^["']|["']$/g, ""))
        .filter(Boolean);
    } else {
      value = value.replace(/^["']|["']$/g, "");
    }
    out[key] = value;
  }
  return out;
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

function extractSourceFileRefs(src) {
  const refs = [];
  const re = /```[a-z]+\s+file=<rootDir>\/([^\s`]+)/g;
  for (const m of src.matchAll(re)) {
    refs.push(m[1]);
  }
  return refs;
}

function readIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function resolveAnimataSourceRef(sub) {
  const tsx = path.join(ROOT, "animata", `${sub}.tsx`);
  const ts = path.join(ROOT, "animata", `${sub}.ts`);
  if (fs.existsSync(tsx)) return `animata/${sub}.tsx`;
  if (fs.existsSync(ts)) return `animata/${sub}.ts`;
  return null;
}

function hasPublishedRegistryDoc(sub) {
  const parts = sub.split("/");
  if (parts.length < 2) return false;
  const [cat, name] = parts;
  const mdxPath = path.join(DOCS_DIR, cat, `${name}.mdx`);
  if (!fs.existsSync(mdxPath)) return false;
  const fm = parseFrontmatter(fs.readFileSync(mdxPath, "utf8"));
  return fm.published !== "false";
}

/**
 * Installed files live under components/animata/<category>/, so `@/animata/...` imports would not
 * resolve in a consumer project. Same-folder imports become `./name`; everything else points at
 * `@/components/animata/...`, which the shadcn CLI rewrites to the project's components alias.
 */
function rewriteAnimataImports(content, fileRef) {
  const dir = path.posix.dirname(fileRef);
  return content.replace(
    /(from\s+|import\s*\(\s*|import\s+)(["'])@\/animata\/([^"']+)\2/g,
    (_match, lead, quote, sub) => {
      const importDir = path.posix.dirname(`animata/${sub}`);
      if (importDir === dir) return `${lead}${quote}./${path.posix.basename(sub)}${quote}`;
      return `${lead}${quote}@/components/animata/${sub}${quote}`;
    },
  );
}

/**
 * No `target`: the shadcn CLI then places each file under the project's own aliases (including
 * `src/` layouts), keeping the nested animata/<category>/ folders.
 */
function registryFileEntry(ref, content) {
  const installPath = ref.startsWith("components/") ? ref : `components/${ref}`;
  const rewriteRef = ref.startsWith("components/") ? ref.slice("components/".length) : ref;
  return {
    path: installPath,
    type: "registry:component",
    content: rewriteAnimataImports(content, rewriteRef),
  };
}

function resolveRelativeImport(dir, spec) {
  const base = path.posix.normalize(path.posix.join(dir, spec));
  const absBase = path.resolve(ROOT, base);
  const relToRoot = path.relative(ROOT, absBase);
  if (relToRoot.startsWith("..") || path.isAbsolute(relToRoot)) {
    return null;
  }
  if (path.extname(base)) {
    return readIfExists(absBase) ? base : null;
  }
  for (const ext of [".tsx", ".ts"]) {
    const candidate = `${base}${ext}`;
    if (readIfExists(path.join(ROOT, candidate))) {
      return candidate;
    }
  }
  const indexTsx = path.posix.join(base, "index.tsx");
  if (readIfExists(path.join(ROOT, indexTsx))) {
    return indexTsx;
  }
  const indexTs = path.posix.join(base, "index.ts");
  if (readIfExists(path.join(ROOT, indexTs))) {
    return indexTs;
  }
  return null;
}

function addBundledSourceFile(ref, files, bundledRefs, queue) {
  if (bundledRefs.has(ref)) return false;
  const abs = path.join(ROOT, ref);
  const content = readIfExists(abs);
  if (!content) return false;
  bundledRefs.add(ref);
  files.push(registryFileEntry(ref, content));
  queue.push(content);

  const dir = path.posix.dirname(ref);
  for (const spec of parseImports(content)) {
    if (!spec.startsWith("./")) continue;

    if (spec.endsWith(".css")) {
      const cssRef = path.posix.normalize(path.posix.join(dir, spec));
      addBundledSourceFile(cssRef, files, bundledRefs, queue);
      continue;
    }

    const coLocatedRef = resolveRelativeImport(dir, spec);
    if (coLocatedRef) {
      addBundledSourceFile(coLocatedRef, files, bundledRefs, queue);
    }
  }

  return true;
}

function parseImports(source) {
  const imports = [];
  const re =
    /(?:import\s+(?:[^'"]*?\s+from\s+)?|export\s+(?:type\s+)?(?:\*|\{[^}]*\})\s+from\s+)["']([^"']+)["']/g;
  for (const m of source.matchAll(re)) {
    imports.push(m[1]);
  }
  return imports;
}

function classifyImports(source) {
  const animataRefs = new Set();
  const uiRefs = new Set();
  const hookRefs = new Set();
  const libRefs = new Set();
  const packages = new Set();
  const componentRefs = new Set();
  for (const spec of parseImports(source)) {
    if (spec.startsWith("@/animata/")) {
      const sub = spec.slice("@/animata/".length);
      animataRefs.add(sub);
    } else if (spec.startsWith("@/components/ui/")) {
      uiRefs.add(spec.slice("@/components/ui/".length));
    } else if (spec.startsWith("@/components/")) {
      componentRefs.add(spec.slice("@/components/".length));
    } else if (spec.startsWith("@/hooks/")) {
      hookRefs.add(spec.slice("@/hooks/".length));
    } else if (spec.startsWith("@/lib/") && !spec.endsWith("/utils")) {
      libRefs.add(spec.slice("@/lib/".length));
    } else if (!spec.startsWith(".") && !spec.startsWith("@/")) {
      const pkgName = spec.startsWith("@")
        ? spec.split("/").slice(0, 2).join("/")
        : spec.split("/")[0];
      if (!HOST_PACKAGES.has(pkgName)) packages.add(pkgName);
    }
  }
  return { animataRefs, uiRefs, hookRefs, libRefs, componentRefs, packages };
}

/** shadcn projects only guarantee `cn` in lib/utils; any other helper would not exist there. */
function extraUtilsImports(source) {
  const names = [];
  for (const m of source.matchAll(
    /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*["']@\/lib\/utils["']/g,
  )) {
    for (const raw of m[1].split(",")) {
      const name = raw
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)[0];
      if (name && name !== "cn" && name !== "ClassValue") names.push(name);
    }
  }
  return names;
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

  const fileRefs = extractSourceFileRefs(src);
  const primaryRef =
    fileRefs.find((ref) => ref.startsWith("animata/") && ref.endsWith(`/${name}.tsx`)) ||
    fileRefs.find((ref) => ref.startsWith("animata/"));

  if (!primaryRef) {
    console.warn(`  skip: no animata source ref in ${rel}`);
    return null;
  }

  const primaryAbsPath = path.join(ROOT, primaryRef);
  const primarySource = readIfExists(primaryAbsPath);
  if (!primarySource) {
    console.warn(`  skip: source missing at ${primaryRef} (referenced by ${rel})`);
    return null;
  }

  const bundledRefs = new Set();
  const files = [];
  const queue = [];
  if (!addBundledSourceFile(primaryRef, files, bundledRefs, queue)) {
    console.warn(`  skip: could not bundle ${primaryRef} (referenced by ${rel})`);
    return null;
  }

  for (const ref of fileRefs) {
    if (ref === primaryRef) continue;
    if (ref.startsWith("hooks/")) continue;
    addBundledSourceFile(ref, files, bundledRefs, queue);
  }

  // npm deps come from what the bundled files import; the doc's `npm install` line is not the
  // source of truth (it drifts, and often lists packages only the demo uses).
  const dependencies = new Set();
  const unresolved = [];
  const registryDependencies = new Set();
  const processedHooks = new Set();
  while (queue.length) {
    const source = queue.shift();
    const { animataRefs, uiRefs, hookRefs, libRefs, componentRefs, packages } =
      classifyImports(source);

    for (const pkgName of packages) dependencies.add(pkgName);
    for (const name of extraUtilsImports(source)) unresolved.push(`${name} from @/lib/utils`);

    for (const sub of componentRefs) {
      const ref = resolveRelativeImport("components", `./${sub}`);
      if (!ref || !addBundledSourceFile(ref, files, bundledRefs, queue)) {
        if (!ref) unresolved.push(`@/components/${sub}`);
      }
    }
    for (const sub of libRefs) unresolved.push(`@/lib/${sub}`);

    for (const sub of animataRefs) {
      const ref = resolveAnimataSourceRef(sub);
      if (ref && !hasPublishedRegistryDoc(sub)) {
        if (ref !== primaryRef) {
          addBundledSourceFile(ref, files, bundledRefs, queue);
        }
        if (ref === primaryRef || bundledRefs.has(ref)) {
          continue;
        }
      }
      const parts = sub.split("/");
      if (parts.length < 2) continue;
      const [cat, comp] = parts;
      registryDependencies.add(`${SITE_URL}/r/${cat}/${comp}.json`);
    }
    for (const ui of uiRefs) {
      registryDependencies.add(ui);
    }
    for (const hookName of hookRefs) {
      if (processedHooks.has(hookName)) continue;
      processedHooks.add(hookName);
      const hookSource =
        readIfExists(path.join(HOOKS_DIR, `${hookName}.ts`)) ||
        readIfExists(path.join(HOOKS_DIR, `${hookName}.tsx`));
      if (!hookSource) continue;
      const ext = fs.existsSync(path.join(HOOKS_DIR, `${hookName}.ts`)) ? "ts" : "tsx";
      files.push({
        path: `hooks/${hookName}.${ext}`,
        type: "registry:hook",
        content: hookSource,
      });
      queue.push(hookSource);
    }
  }

  if (unresolved.length) {
    throw new Error(
      `${rel}: imports that cannot be bundled: ${[...new Set(unresolved)].join(", ")}`,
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
