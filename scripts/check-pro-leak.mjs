// Fails the build when the source of an Animata Pro component shows up in the built site.
// Pro pages publish their preview (compiled, minified code) but never their source: not in the
// registry, page data, Markdown copies, llms.txt, demo sources or source maps. Run after the
// build: node scripts/check-pro-leak.mjs [dir=out]
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const OUT = path.resolve(process.argv[2] ?? "out");
const MANIFEST = path.join(ROOT, "pro", "mounted.json");

if (!fs.existsSync(MANIFEST)) {
  console.log("[pro-leak] no Pro files mounted: nothing to check");
  process.exit(0);
}

const { files } = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
const sources = files.filter(
  (file) => /\.(tsx?|css)$/.test(file) && !file.endsWith(".stories.tsx"),
);

/** Lines distinctive enough that only the source itself would contain them. */
function fingerprints(code) {
  return code
    .split("\n")
    .map((line) => line.trim())
    .filter(
      (line) =>
        line.length >= 32 &&
        !/^(import|export \{|\/\/|\/\*|\*)/.test(line) &&
        // Type annotations never survive compilation, so these lines only exist in source.
        /(:\s*(string|number|boolean|React\.|HTMLAttributes|\{)|interface |type \w+ =)/.test(line),
    )
    .slice(0, 6);
}

const checks = sources.map((file) => {
  const code = fs.readFileSync(path.join(ROOT, file), "utf8");
  // A copied file carries its opening as written; a raw import carries it as one escaped string.
  const raw = code.slice(0, 240);
  const openings = [raw, JSON.stringify(raw).slice(1, -1)];
  return { file, lines: fingerprints(code), openings };
});

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

/**
 * The same text as a reader sees it: JSON string escapes undone, tags dropped, entities decoded.
 * Highlighted code is split into token spans and escaped, so raw matching alone misses it.
 */
function readable(text) {
  let shown = text
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\(["\\/])/g, "$1")
    .replace(/\\n/g, "\n");
  // Drop tags until none are left (one pass can join the halves of a new one). The result is
  // only searched, never rendered.
  for (let before = ""; before !== shown; ) {
    before = shown;
    shown = shown.replace(/<[^>]*>/g, "");
  }
  return shown
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const leaks = [];
let scanned = 0;
for (const file of walk(OUT)) {
  if (file.endsWith(".map")) {
    leaks.push(`${path.relative(OUT, file)}: source maps must not be published`);
    continue;
  }
  if (!/\.(html|json|md|txt|xml|js|mjs|css|ts|tsx|jsx)$/.test(file)) continue;
  const text = fs.readFileSync(file, "utf8");
  const shown = /\.(html|json|md|txt|xml)$/.test(file) ? readable(text) : text;
  scanned++;
  for (const { file: source, lines, openings } of checks) {
    if (openings.some((opening) => text.includes(opening)))
      leaks.push(`${path.relative(OUT, file)}: opening of ${source}`);
    for (const line of lines) {
      if (
        text.includes(line) ||
        text.includes(JSON.stringify(line).slice(1, -1)) ||
        shown.includes(line)
      ) {
        leaks.push(`${path.relative(OUT, file)}: line of ${source}: ${line.slice(0, 60)}`);
        break;
      }
    }
  }
}

if (leaks.length) {
  console.error(`[pro-leak] Pro source found in the built site:\n  ${leaks.join("\n  ")}`);
  process.exit(1);
}
console.log(
  `[pro-leak] OK: ${sources.length} Pro source files, none in ${scanned} built files (${path.relative(ROOT, OUT)}/)`,
);
