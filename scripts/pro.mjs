// Animata Pro components live in a private repository. The site builds without them; when the
// build can reach that repository, this script puts its published components in place:
//
//   node scripts/pro.mjs            fetch (if needed) and mount
//   node scripts/pro.mjs unmount    remove every mounted file
//
// Where the Pro files come from, in order:
//   PRO_SOURCE=<path>               a local checkout (development)
//   ANIMATA_PRO_TOKEN=<token>       a read-only token; the build clones PRO_REPO (owner/name)
//                                   at PRO_REF (default main)
//   neither, or PRO_DISABLED=1      nothing is mounted and the site builds without Pro
//                                   (build:next sets it: the /pro page and leak check are
//                                   only in the main build)
//
// Mounting copies each published Pro page (web/content/docs/<category>/<name>.mdx) and the files
// its component needs (web/animata/..., web/lib/pro/...) to the same places in this repository,
// so every build step treats them like the rest of the library. The pages carry `pro: true`,
// which keeps their source out of everything the site publishes (see scripts/check-pro-leak.mjs).
// Mounted files are listed in pro/mounted.json and kept out of git.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const PRO_DIR = path.join(ROOT, "pro");
const CHECKOUT = path.join(PRO_DIR, "repo");
const MANIFEST = path.join(PRO_DIR, "mounted.json");
const REPO = process.env.PRO_REPO;
const EXTENSIONS = ["", ".tsx", ".ts", ".css", "/index.tsx", "/index.ts"];

function log(message) {
  console.log(`[pro] ${message}`);
}

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  } catch {
    return { files: [] };
  }
}

function unmount() {
  const { files } = readManifest();
  for (const file of files) fs.rmSync(path.join(ROOT, file), { force: true });
  fs.rmSync(MANIFEST, { force: true });
  exclude([]);
  if (files.length) log(`removed ${files.length} mounted files`);
}

/** The Pro checkout to mount from, or null to build without Pro. */
function source() {
  if (process.env.PRO_DISABLED) return null;
  if (process.env.PRO_SOURCE) return path.resolve(process.env.PRO_SOURCE);
  const token = process.env.ANIMATA_PRO_TOKEN;
  if (!token) return null;
  // Branches opened by dependency bots run code nobody has reviewed yet: they never get Pro.
  const branch = process.env.CF_PAGES_BRANCH ?? "";
  if (/^(dependabot|renovate)\//.test(branch)) {
    log(`branch ${branch}: building without Pro`);
    return null;
  }
  if (!REPO) throw new Error("ANIMATA_PRO_TOKEN is set but PRO_REPO (owner/name) is not");
  const ref = process.env.PRO_REF || "main";
  fs.rmSync(CHECKOUT, { recursive: true, force: true });
  fs.mkdirSync(PRO_DIR, { recursive: true });
  // The token goes in a header, not the URL, so it is never written to .git/config or logs.
  const auth = Buffer.from(`x-access-token:${token}`).toString("base64");
  execFileSync(
    "git",
    [
      "-c",
      `http.extraHeader=Authorization: Basic ${auth}`,
      "clone",
      "--quiet",
      "--depth=1",
      `--branch=${ref}`,
      `https://github.com/${REPO}.git`,
      CHECKOUT,
    ],
    { stdio: ["ignore", "inherit", "inherit"] },
  );
  const sha = execFileSync("git", ["-C", CHECKOUT, "rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  log(`cloned ${REPO}@${ref} (${sha.slice(0, 7)})`);
  return CHECKOUT;
}

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

/** Resolves an import inside the Pro web/ folder; package imports and site files return null. */
function resolveImport(web, from, specifier) {
  let base;
  if (specifier.startsWith(".")) base = path.resolve(path.dirname(from), specifier);
  else if (specifier.startsWith("@/")) base = path.join(web, specifier.slice(2));
  else return null;
  for (const extension of EXTENSIONS) {
    const candidate = base + extension;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/** A file plus every Pro file it imports, followed through. */
function withImports(web, start, found = new Set()) {
  if (found.has(start)) return found;
  found.add(start);
  if (!/\.(tsx?|css)$/.test(start)) return found;
  const code = fs.readFileSync(start, "utf8");
  const specifiers = [
    ...code.matchAll(/(?:from\s*|import\s*\(?\s*|@import\s+)["']([^"']+)["']/g),
  ].map((match) => match[1]);
  for (const specifier of specifiers) {
    const resolved = resolveImport(web, start, specifier);
    if (resolved) withImports(web, resolved, found);
  }
  return found;
}

function exclude(files) {
  const excludeFile = path.join(ROOT, ".git", "info", "exclude");
  if (!fs.existsSync(path.dirname(excludeFile))) return;
  const begin = "# animata-pro mounted files (scripts/pro.mjs)";
  const end = "# end animata-pro";
  const current = fs.existsSync(excludeFile) ? fs.readFileSync(excludeFile, "utf8") : "";
  // Plain text search: the markers hold characters a RegExp would read as syntax. Every old
  // block goes, so a checkout that collected several is cleaned up too.
  let kept = current;
  for (let start = kept.indexOf(begin); start !== -1; start = kept.indexOf(begin)) {
    const stop = kept.indexOf(end, start);
    kept = kept.slice(0, start) + (stop === -1 ? "" : kept.slice(stop + end.length));
  }
  kept = kept.trimEnd();
  const block = [begin, ...files.map((file) => `/${file}`), end].join("\n");
  fs.writeFileSync(excludeFile, `${kept ? `${kept}\n` : ""}${block}\n`);
}

function isTracked(file) {
  try {
    execFileSync("git", ["ls-files", "--error-unmatch", file], { cwd: ROOT, stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

function mount(from) {
  const web = path.join(from, "web");
  const docsRoot = path.join(web, "content", "docs");
  const pages = walk(docsRoot).filter((file) => file.endsWith(".mdx"));
  const files = new Set();
  for (const page of pages) {
    files.add(page);
    const [category, file] = path.relative(docsRoot, page).split(path.sep);
    const name = file.replace(/\.mdx$/, "");
    // A `file=` code fence pastes a file into the page, which would publish Pro source.
    // Backtick and tilde fences alike.
    if (/^\s*(`{3,}|~{3,})[^\n]*\bfile=/m.test(fs.readFileSync(page, "utf8"))) {
      throw new Error(
        `${category}/${name}: Pro pages cannot import source with a file= code fence`,
      );
    }
    for (const ext of [".tsx", ".stories.tsx"]) {
      const component = path.join(web, "animata", category, `${name}${ext}`);
      if (!fs.existsSync(component)) throw new Error(`${category}/${name}: missing ${name}${ext}`);
      const imports = withImports(web, component);
      // The registry installs a component's own files beside it, so it cannot ship @/lib/ files.
      const libFile =
        ext === ".tsx" && [...imports].find((f) => f.startsWith(path.join(web, "lib")));
      if (libFile) {
        throw new Error(
          `${category}/${name}: imports ${path.relative(web, libFile)}; move it beside the component`,
        );
      }
      for (const file of imports) files.add(file);
    }
  }

  const sources = [...files].sort();
  // Check every target before copying anything, so a refusal leaves no Pro file behind.
  for (const file of sources) {
    const target = path.relative(web, file);
    if (isTracked(target)) {
      throw new Error(`${target} is a file of this repository; a Pro file cannot replace it`);
    }
  }
  const mounted = [];
  try {
    for (const file of sources) {
      const target = path.relative(web, file);
      fs.mkdirSync(path.dirname(path.join(ROOT, target)), { recursive: true });
      fs.copyFileSync(file, path.join(ROOT, target));
      mounted.push(target.split(path.sep).join("/"));
    }
    fs.mkdirSync(PRO_DIR, { recursive: true });
    fs.writeFileSync(
      MANIFEST,
      `${JSON.stringify({ pages: pages.length, files: mounted }, null, 2)}\n`,
    );
  } catch (error) {
    // Without a manifest the next unmount could not find these files, so they go now.
    for (const file of mounted) fs.rmSync(path.join(ROOT, file), { force: true });
    fs.rmSync(MANIFEST, { force: true });
    throw error;
  }
  exclude(mounted);
  log(`mounted ${pages.length} Pro pages (${mounted.length} files)`);
}

const command = process.argv[2] ?? "mount";
unmount();
if (command === "mount") {
  const from = source();
  if (from) mount(from);
  else if (process.env.PRO_DISABLED) log("PRO_DISABLED is set: building without Pro");
  else log("no PRO_SOURCE or ANIMATA_PRO_TOKEN: building without Pro");
} else if (command !== "unmount") {
  console.error(`[pro] unknown command: ${command}`);
  process.exit(1);
}
