import fs from "node:fs";
import path from "node:path";

/**
 * Components install into any React app: Next.js, TanStack Start, Vite or React Router.
 * Fails the build when a component imports from Next.js, or uses client-only React without
 * "use client" (Next.js needs it; other frameworks ignore it).
 */
const ROOT = path.resolve("animata");

const NEXT_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']next(?:\/[^"']*)?["']/;
const CLIENT_ONLY = [
  /\buse(?:State|Effect|LayoutEffect|InsertionEffect|Ref|Callback|Memo|Reducer|Context|Id|Transition|SyncExternalStore|ImperativeHandle|DeferredValue|Optimistic|ActionState)\s*[(<]/,
  /\son[A-Z]\w*=\{/,
  /from\s+["']motion(?:\/react)?["']/,
];

/** True when "use client" opens the file, after any leading comments. */
function hasUseClient(source) {
  let rest = source.trimStart();
  for (;;) {
    if (rest.startsWith("//")) {
      const end = rest.indexOf("\n");
      rest = end === -1 ? "" : rest.slice(end + 1).trimStart();
    } else if (rest.startsWith("/*")) {
      const end = rest.indexOf("*/");
      rest = end === -1 ? "" : rest.slice(end + 2).trimStart();
    } else {
      return rest.startsWith('"use client"') || rest.startsWith("'use client'");
    }
  }
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    if (!/\.(tsx|ts|jsx|js)$/.test(entry.name)) return [];
    if (/\.stories\.[jt]sx?$/.test(entry.name)) return [];
    return [full];
  });
}

const problems = [];
for (const file of walk(ROOT)) {
  const source = fs.readFileSync(file, "utf8");
  const rel = path.relative(process.cwd(), file);
  if (NEXT_IMPORT.test(source)) {
    problems.push(`${rel}: imports from Next.js. Use plain React and HTML so it works in any app.`);
  }
  if (/\.[jt]sx$/.test(file) && !hasUseClient(source)) {
    const hit = CLIENT_ONLY.find((pattern) => pattern.test(source));
    if (hit) {
      problems.push(
        `${rel}: uses hooks, event handlers or Motion without "use client" at the top.`,
      );
    }
  }
}

if (problems.length) {
  console.error(`Components that won't install cleanly in every React app:\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log("Components are framework-agnostic.");
