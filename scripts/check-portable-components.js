import fs from "node:fs";
import path from "node:path";

/**
 * Components install into any React app: Next.js, TanStack Start, Vite or React Router.
 * Fails the build when a component imports from Next.js, or uses client-only React without
 * "use client" (Next.js needs it; other frameworks ignore it). Also fails on Node-only types
 * (Vite apps don't load them) and on CSS that pulls in this site's own stylesheets.
 */
const ROOT = path.resolve("animata");

const NEXT_IMPORT = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']next(?:\/[^"']*)?["']/;
const CLIENT_ONLY = [
  /\buse(?:State|Effect|LayoutEffect|InsertionEffect|Ref|Callback|Memo|Reducer|Context|Id|Transition|SyncExternalStore|ImperativeHandle|DeferredValue|Optimistic|ActionState)\s*[(<]/,
  /\son[A-Z]\w*=\{/,
  /from\s+["']motion(?:\/react)?["']/,
];
/** Context can't be created on the server, so any module that creates one needs "use client". */
const CREATE_CONTEXT = /\bcreateContext\s*[(<]/;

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

/** `@reference` / `@import` of anything but Tailwind itself only resolves inside this repo. */
const SITE_CSS_IMPORT =
  /@(?:reference|import)\s+(?:url\(\s*["']?|["'])(?!tailwindcss["')\s])([^"')\s]+)/;
/** Site-only tiles for /components; never published to the registry. */
const SITE_ONLY_DIRS = [path.join(ROOT, "skeleton")];

function walk(dir, pattern = /\.(tsx|ts|jsx|js)$/) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full, pattern);
    if (!pattern.test(entry.name)) return [];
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
  if (/\bNodeJS\./.test(source)) {
    problems.push(
      `${rel}: uses the NodeJS namespace. Use ReturnType<typeof setTimeout> and similar.`,
    );
  }
  if (CREATE_CONTEXT.test(source) && !hasUseClient(source)) {
    problems.push(`${rel}: creates a React context without "use client" at the top.`);
  } else if (/\.[jt]sx$/.test(file) && !hasUseClient(source)) {
    const hit = CLIENT_ONLY.find((pattern) => pattern.test(source));
    if (hit) {
      problems.push(
        `${rel}: uses hooks, event handlers or Motion without "use client" at the top.`,
      );
    }
  }
}

for (const file of walk(ROOT, /\.css$/)) {
  if (SITE_ONLY_DIRS.some((dir) => file.startsWith(dir + path.sep))) continue;
  const match = fs.readFileSync(file, "utf8").match(SITE_CSS_IMPORT);
  if (match) {
    problems.push(
      `${path.relative(process.cwd(), file)}: imports ${match[1]}, which only resolves in this repo. Use @reference "tailwindcss", or move theme classes to the component.`,
    );
  }
}

if (problems.length) {
  console.error(`Components that won't install cleanly in every React app:\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log("Components are framework-agnostic.");
