// The files that make up a component: the ones its docs page asks you to copy, plus every file
// those import from beside them (stylesheets, helpers, hooks). The shadcn registry build and the
// Source tab on component pages both read this list, so they always agree.
import fs from "node:fs";
import path from "node:path";

/** @typedef {{ ref: string; kind: "component" | "hook"; content: string }} ComponentFile */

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

/** Files a docs page pulls in with ```lang file=<rootDir>/path``` blocks, in page order. */
export function extractSourceFileRefs(src) {
  const refs = [];
  const re = /```[a-z]+\s+file=<rootDir>\/([^\s`]+)/g;
  for (const m of src.matchAll(re)) {
    refs.push(m[1]);
  }
  return refs;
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
 * Everything needed to install the component documented by `mdxSource` (a docs page named
 * `name`), or null when the page has no component source.
 *
 * Other published components it imports are not bundled; they come back as
 * `componentDependencies` ("category/name") so the registry can install them by URL.
 *
 * @param {{ root: string; mdxSource: string; name: string }} options
 * @returns {{ primaryRef: string; files: ComponentFile[]; componentDependencies: Set<string>; uiDependencies: Set<string> } | { error: string }}
 */
export function collectComponentFiles({ root, mdxSource, name }) {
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
    files.push({ ref, kind: "component", content });
    queue.push(content);

    const dir = path.posix.dirname(ref);
    for (const spec of parseImports(content)) {
      if (!spec.startsWith("./")) continue;
      if (spec.endsWith(".css")) {
        add(path.posix.normalize(path.posix.join(dir, spec)));
        continue;
      }
      const coLocated = resolveRelativeImport(dir, spec);
      if (coLocated) add(coLocated);
    }
    return true;
  };

  const fileRefs = extractSourceFileRefs(mdxSource);
  const primaryRef =
    fileRefs.find((ref) => ref.startsWith("animata/") && ref.endsWith(`/${name}.tsx`)) ||
    fileRefs.find((ref) => ref.startsWith("animata/"));
  if (!primaryRef) return { error: "no animata source ref" };
  if (!readIfExists(path.join(root, primaryRef))) {
    return { error: `source missing at ${primaryRef}` };
  }
  if (!add(primaryRef)) return { error: `could not bundle ${primaryRef}` };

  for (const ref of fileRefs) {
    if (ref === primaryRef || ref.startsWith("hooks/")) continue;
    add(ref);
  }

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
      files.push({ ref: `hooks/${hookName}.${ext}`, kind: "hook", content });
      queue.push(content);
    }
  }

  return { primaryRef, files, componentDependencies, uiDependencies };
}
