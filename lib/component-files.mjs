// The files that make up a component: its main file plus every file it imports from beside it
// (stylesheets, helpers, hooks), each with the path it installs to. The shadcn registry, the
// Source tab, the manual install steps, and the Markdown copy of each page all read this list.
import fs from "node:fs";
import path from "node:path";

/**
 * @typedef {object} ComponentFile
 * @property {string} ref Path in this repository.
 * @property {"component" | "hook"} kind
 * @property {string} target Path it installs to in a project.
 * @property {string} content The file as it is in this repository.
 * @property {string} installContent The file as the CLI writes it.
 */

export function parseFrontmatter(src) {
  const normalized = src.replace(/\r\n/g, "\n");
  const match = normalized.match(/^---\n([\s\S]*?)\n---/);
  if (!match) return {};
  /** @type {Record<string, string | string[]>} */
  const out = {};
  for (const line of match[1].split("\n")) {
    const eq = line.indexOf(":");
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    /** @type {string | string[]} */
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

/** Animata Pro pages: public page and preview, source only through the token-gated registry. */
export function isProDoc(frontmatter) {
  const value = frontmatter.pro;
  if (typeof value !== "string") return false;
  // Read it as YAML does: drop a trailing comment and a !!bool tag, accept every spelling of true.
  const plain = value
    .replace(/\s+#.*$/, "")
    .replace(/^!!bool\s+/, "")
    .trim()
    .replace(/^["']|["']$/g, "");
  return /^(true|yes|on)$/i.test(plain);
}

/** Pages that scripts/pro.mjs mounted from the Pro repository, as content/docs/<cat>/<name>.mdx. */
function mountedProPages(root) {
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(root, "pro", "mounted.json"), "utf8"));
    return new Set(manifest.files.filter((file) => file.endsWith(".mdx")));
  } catch {
    return new Set();
  }
}

/**
 * A page is Pro when its frontmatter says so or when it was mounted from the Pro repository. The
 * second test holds however the frontmatter is written, so a mounted page never goes out public.
 */
export function isProPage(root, category, name, frontmatter) {
  return isProDoc(frontmatter) || mountedProPages(root).has(`content/docs/${category}/${name}.mdx`);
}

/**
 * True when MDX may have a code fence whose meta carries `file=` (the fence is replaced
 * by that file's source at build time). Fails closed: any line with three or more
 * backticks or tildes followed by `file=` counts, whatever comes before it (indent,
 * blockquote, list marker, JSX), so a container syntax cannot slip one through.
 */
export function hasFileFence(src) {
  return /(`{3,}|~{3,})[^\n]*\bfile(=|&#0*61;|&#x0*3d;|&equals;)/i.test(src);
}

export function extractBlocks(src, lang) {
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

/**
 * npm packages the page's own code examples import (e.g. an icon set used in Usage), so the
 * manual steps install everything the examples need, not only what the component does.
 */
export function extractExamplePackages(src) {
  const packages = new Set();
  for (const lang of ["tsx", "jsx", "ts", "js"]) {
    for (const block of extractBlocks(src, lang)) {
      if (block.meta.includes("file=")) continue;
      for (const spec of parseImports(block.body)) {
        if (spec.startsWith(".") || spec.startsWith("@/")) continue;
        const pkg = packageName(spec);
        if (!PROVIDED_PACKAGES.has(pkg)) packages.add(pkg);
      }
    }
  }
  return packages;
}

/**
 * Imports as they read after install. Co-located helpers (e.g. tabs/shared) become ./shared;
 * other components move under @/components/animata, where the CLI and the manual steps put them.
 */
function rewriteAnimataImports(content, fileRef) {
  const dir = path.posix.dirname(fileRef);
  return content.replace(
    /(from\s+|import\s+)(["'])@\/animata\/([^"']+)\2/g,
    (_, kw, quote, sub) => {
      const importDir = path.posix.dirname(`animata/${sub}`);
      if (importDir === dir) return `${kw}${quote}./${path.posix.basename(sub)}${quote}`;
      return `${kw}${quote}@/components/animata/${sub}${quote}`;
    },
  );
}

function componentFile(ref, content) {
  const target = ref.startsWith("components/") ? ref : `components/${ref}`;
  const rewriteRef = ref.startsWith("components/") ? ref.slice("components/".length) : ref;
  return {
    ref,
    kind: /** @type {const} */ ("component"),
    target,
    content,
    installContent: rewriteAnimataImports(content, rewriteRef),
  };
}

export function parseImports(source) {
  const imports = [];
  const re =
    /(?:import\s+(?:[^'"]*?\s+from\s+)?|export\s+(?:type\s+)?(?:\*|\{[^}]*\})\s+from\s+)["']([^"']+)["']/g;
  for (const m of source.matchAll(re)) {
    imports.push(m[1]);
  }
  return imports;
}

/** Packages every project has already: never listed as something to install. */
const PROVIDED_PACKAGES = new Set(["react", "react-dom", "next"]);

/** The npm package a bare import comes from: `motion/react` is `motion`, `@scope/pkg/x` is `@scope/pkg`. */
function packageName(spec) {
  const parts = spec.split("/");
  return spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

function isReExportOnly(source) {
  const code = source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/^\s*["']use client["'];?\s*$/gm, "");
  const statements = code.split(/;|\n/).filter((line) => line.trim());
  return statements.length > 0 && statements.every((line) => /^\s*export\s.*\sfrom\s/.test(line));
}

function readIfExists(filePath) {
  try {
    return fs.readFileSync(filePath, "utf8");
  } catch {
    return null;
  }
}

function classifyImports(source) {
  const animataRefs = new Set();
  const uiRefs = new Set();
  const hookRefs = new Set();
  const componentRefs = new Set();
  const libRefs = new Set();
  for (const spec of parseImports(source)) {
    if (spec.startsWith("@/animata/")) {
      animataRefs.add(spec.slice("@/animata/".length));
    } else if (spec.startsWith("@/components/ui/")) {
      uiRefs.add(spec.slice("@/components/ui/".length));
    } else if (spec.startsWith("@/components/")) {
      componentRefs.add(spec.slice("@/components/".length));
    } else if (spec.startsWith("@/hooks/")) {
      hookRefs.add(spec.slice("@/hooks/".length));
    } else if (spec.startsWith("@/lib/") && spec !== "@/lib/utils") {
      libRefs.add(spec.slice("@/lib/".length));
    }
  }
  return { animataRefs, uiRefs, hookRefs, componentRefs, libRefs };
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

/**
 * Everything needed to install the component `animata/{category}/{name}`.
 *
 * Other published components it imports are not bundled; they come back as
 * `componentDependencies` ("category/name") so the registry can install them by URL.
 *
 * @param {{ root: string; category: string; name: string }} options
 * Packages come from the files' own imports, so the list cannot drift from the code.
 *
 * @returns {{ primaryRef: string; files: ComponentFile[]; componentDependencies: Set<string>; uiDependencies: Set<string>; packageDependencies: Set<string>; usesUtils: boolean; unresolved: string[] } | { error: string }}
 */
export function collectComponentFiles({ root, category, name }) {
  const docsDir = path.join(root, "content", "docs");
  const hooksDir = path.join(root, "hooks");

  const resolveAnimataSourceRef = (sub) => {
    if (fs.existsSync(path.join(root, "animata", `${sub}.tsx`))) return `animata/${sub}.tsx`;
    if (fs.existsSync(path.join(root, "animata", `${sub}.ts`))) return `animata/${sub}.ts`;
    return null;
  };

  const hasPublishedDoc = (sub) => {
    const parts = sub.split("/");
    if (parts.length < 2) return false;
    const [cat, comp] = parts;
    const mdxPath = path.join(docsDir, cat, `${comp}.mdx`);
    if (!fs.existsSync(mdxPath)) return false;
    return parseFrontmatter(fs.readFileSync(mdxPath, "utf8")).published !== "false";
  };

  const resolveRelativeImport = (dir, spec) => {
    const base = path.posix.normalize(path.posix.join(dir, spec));
    const relToRoot = path.relative(root, path.resolve(root, base));
    if (relToRoot.startsWith("..") || path.isAbsolute(relToRoot)) return null;
    if (path.extname(base)) return readIfExists(path.join(root, base)) ? base : null;
    const candidates = [
      `${base}.tsx`,
      `${base}.ts`,
      path.posix.join(base, "index.tsx"),
      path.posix.join(base, "index.ts"),
    ];
    return candidates.find((candidate) => readIfExists(path.join(root, candidate))) ?? null;
  };

  /** @type {ComponentFile[]} */
  const files = [];
  const bundled = new Set();
  const queue = [];

  const add = (ref) => {
    if (bundled.has(ref)) return false;
    const content = readIfExists(path.join(root, ref));
    if (!content) return false;
    bundled.add(ref);
    files.push(componentFile(ref, content));
    queue.push(content);

    const dir = path.posix.dirname(ref);
    for (const spec of parseImports(content)) {
      if (!spec.startsWith("./") && !spec.startsWith("../")) continue;
      if (spec.endsWith(".css")) {
        add(path.posix.normalize(path.posix.join(dir, spec)));
        continue;
      }
      const coLocated = resolveRelativeImport(dir, spec);
      if (coLocated) add(coLocated);
    }
    return true;
  };

  const primaryRef = resolveAnimataSourceRef(`${category}/${name}`);
  if (!primaryRef) return { error: `no source at animata/${category}/${name}.tsx` };
  if (!add(primaryRef)) return { error: `could not bundle ${primaryRef}` };

  const componentDependencies = new Set();
  const uiDependencies = new Set();
  const processedHooks = new Set();
  const unresolved = new Set();
  while (queue.length) {
    const source = queue.shift();
    const { animataRefs, uiRefs, hookRefs, componentRefs, libRefs } = classifyImports(source);

    for (const name of extraUtilsImports(source)) unresolved.add(`${name} from @/lib/utils`);
    for (const sub of componentRefs) {
      const ref = resolveRelativeImport("components", `./${sub}`);
      if (ref) add(ref);
      else unresolved.add(`@/components/${sub}`);
    }
    for (const sub of libRefs) unresolved.add(`@/lib/${sub}`);

    for (const sub of animataRefs) {
      const ref = resolveAnimataSourceRef(sub);
      if (ref && !hasPublishedDoc(sub)) {
        if (ref !== primaryRef) add(ref);
        if (ref === primaryRef || bundled.has(ref)) continue;
      }
      if (sub.split("/").length < 2) continue;
      const [cat, comp] = sub.split("/");
      componentDependencies.add(`${cat}/${comp}`);
    }
    for (const ui of uiRefs) uiDependencies.add(ui);
    for (const hookName of hookRefs) {
      if (processedHooks.has(hookName)) continue;
      processedHooks.add(hookName);
      const ext = fs.existsSync(path.join(hooksDir, `${hookName}.ts`)) ? "ts" : "tsx";
      const content = readIfExists(path.join(hooksDir, `${hookName}.${ext}`));
      if (!content) continue;
      const ref = `hooks/${hookName}.${ext}`;
      files.push({
        ref,
        kind: "hook",
        target: ref,
        content,
        installContent: rewriteAnimataImports(content, ref),
      });
      queue.push(content);
    }
  }

  // A main file that only re-exports (e.g. split-reveal.tsx -> split-reveal/index) is not where
  // anyone wants to start reading, so the file it points to goes first.
  if (isReExportOnly(files[0].content) && files.length > 1) {
    const [entry, target] = files.splice(0, 2);
    files.unshift(target, entry);
  }

  const packageDependencies = new Set();
  let usesUtils = false;
  for (const file of files) {
    if (file.target.endsWith(".css")) continue;
    for (const spec of parseImports(file.content)) {
      if (spec === "@/lib/utils") usesUtils = true;
      if (spec.startsWith(".") || spec.startsWith("@/")) continue;
      const pkg = packageName(spec);
      if (!PROVIDED_PACKAGES.has(pkg)) packageDependencies.add(pkg);
    }
  }

  return {
    primaryRef,
    files,
    componentDependencies,
    uiDependencies,
    packageDependencies,
    usesUtils,
    unresolved: [...unresolved],
  };
}
