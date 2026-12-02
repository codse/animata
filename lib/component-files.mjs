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

/** Packages a docs page installs with `npm install`, in the order it lists them. */
export function extractNpmDependencies(src) {
  const deps = new Set();
  for (const block of extractBlocks(src, "bash")) {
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

/** Co-located helpers (e.g. tabs/shared) resolve with ./shared after install. */
function rewriteCoLocatedAnimataImports(content, fileRef) {
  const dir = path.posix.dirname(fileRef);
  return content.replace(/from (["'])@\/animata\/([^"']+)\1/g, (match, quote, sub) => {
    const importDir = path.posix.dirname(`animata/${sub}`);
    if (importDir !== dir) return match;
    return `from ${quote}./${path.posix.basename(sub)}${quote}`;
  });
}

function componentFile(ref, content) {
  const target = ref.startsWith("components/") ? ref : `components/${ref}`;
  const rewriteRef = ref.startsWith("components/") ? ref.slice("components/".length) : ref;
  return {
    ref,
    kind: /** @type {const} */ ("component"),
    target,
    content,
    installContent: rewriteCoLocatedAnimataImports(content, rewriteRef),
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
  const shapeRefs = new Set();
  for (const spec of parseImports(source)) {
    if (spec.startsWith("@/animata/")) {
      animataRefs.add(spec.slice("@/animata/".length));
    } else if (spec.startsWith("@/components/ui/")) {
      uiRefs.add(spec.slice("@/components/ui/".length));
    } else if (spec.startsWith("@/components/shapes/")) {
      shapeRefs.add(spec.slice("@/components/shapes/".length));
    } else if (spec.startsWith("@/hooks/")) {
      hookRefs.add(spec.slice("@/hooks/".length));
    }
  }
  return { animataRefs, uiRefs, hookRefs, shapeRefs };
}

/**
 * Everything needed to install the component `animata/{category}/{name}`.
 *
 * Other published components it imports are not bundled; they come back as
 * `componentDependencies` ("category/name") so the registry can install them by URL.
 *
 * @param {{ root: string; category: string; name: string }} options
 * @returns {{ primaryRef: string; files: ComponentFile[]; componentDependencies: Set<string>; uiDependencies: Set<string> } | { error: string }}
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
  while (queue.length) {
    const { animataRefs, uiRefs, hookRefs, shapeRefs } = classifyImports(queue.shift());

    for (const shape of shapeRefs) add(`components/shapes/${shape}.tsx`);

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
      files.push({ ref, kind: "hook", target: ref, content, installContent: content });
      queue.push(content);
    }
  }

  return { primaryRef, files, componentDependencies, uiDependencies };
}
