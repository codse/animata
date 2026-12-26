// Animata Pro components are kept outside this repository. The site builds without them; when
// the build can reach them, this script puts the published components in place:
//
//   node scripts/pro.mjs            fetch (if needed) and mount
//   node scripts/pro.mjs unmount    remove every mounted file
//
// Where the Pro files come from, in order:
//   PRO_SOURCE=<path>               a local checkout (development)
//   ANIMATA_PRO_TOKEN=<token>       a read-only token; the build clones PRO_REPO (owner/name)
//                                   at PRO_REF. By default that is main, or on a preview
//                                   build, the Pro branch with the same name if there is one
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

import { hasFileFence } from "../lib/component-files.mjs";

const ROOT = process.cwd();
const PRO_DIR = path.join(ROOT, "pro");
const CHECKOUT = path.join(PRO_DIR, "repo");
const GIT_TIMEOUT = 3 * 60_000;
const MANIFEST = path.join(PRO_DIR, "mounted.json");
const REPO = process.env.PRO_REPO;
const EXTENSIONS = ["", ".tsx", ".ts", ".css", "/index.tsx", "/index.ts"];
// Pro components' entries for lib/preview-media.json, lib/og-manifest.json and
// config/preview-choreography.json. They live in the
// Pro repo (web/lib/pro/), so the public manifests only name public pages; the site merges them in
// when they are mounted, and `pnpm previews:build` / `pnpm og:build` write them back there.
const PRO_MEDIA_FILES = ["preview-media.json", "og-manifest.json", "preview-choreography.json"];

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

/** Mounted files may only land in these folders of the site. */
const MOUNT_ROOTS = ["content/docs/", "animata/", "lib/pro/"];

function isMountTarget(target) {
  return (
    !path.isAbsolute(target) &&
    !target.split("/").includes("..") &&
    MOUNT_ROOTS.some((root) => target.startsWith(root))
  );
}

function unmount() {
  const { files } = readManifest();
  for (const file of files) {
    // Never delete outside the mount folders, or a file the repository has since started tracking.
    if (!isMountTarget(file) || isTracked(file)) continue;
    fs.rmSync(path.join(ROOT, file), { force: true });
  }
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
  // The token goes in a header passed through the environment: not in the URL (.git/config), not
  // on the command line (process list, and the message of a failed command).
  const auth = Buffer.from(`x-access-token:${token}`).toString("base64");
  const url = `https://github.com/${REPO}.git`;
  const git = (action, args) => {
    try {
      return execFileSync("git", args, {
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        // A remote that stops answering fails the build instead of holding it.
        timeout: GIT_TIMEOUT,
        env: {
          ...process.env,
          GIT_TERMINAL_PROMPT: "0",
          GIT_CONFIG_COUNT: "1",
          GIT_CONFIG_KEY_0: "http.https://github.com/.extraHeader",
          GIT_CONFIG_VALUE_0: `Authorization: Basic ${auth}`,
        },
      });
    } catch (error) {
      const reason =
        error.code === "ETIMEDOUT"
          ? `no answer after ${GIT_TIMEOUT / 60_000} minutes`
          : (error.stderr ?? "");
      const detail = String(reason).replaceAll(token, "***").replaceAll(auth, "***").trim();
      throw new Error(`could not ${action}${detail ? `: ${detail}` : ""}`);
    }
  };
  // A change that spans both repositories previews together when its branches share a name. The
  // live site always builds from main.
  const head = `refs/heads/${branch}`;
  const hasTwin =
    !process.env.PRO_REF &&
    branch &&
    branch !== "production" &&
    // Git also lists branches whose name only ends the same, so the name is compared in full.
    git(`look for ${branch} in ${REPO}`, ["ls-remote", "--heads", url, head])
      .split("\n")
      .some((line) => line.split("\t")[1] === head);
  const ref = process.env.PRO_REF || (hasTwin ? branch : "main");
  fs.rmSync(CHECKOUT, { recursive: true, force: true });
  fs.mkdirSync(PRO_DIR, { recursive: true });
  git(`clone ${REPO}@${ref}`, ["clone", "--quiet", "--depth=1", `--branch=${ref}`, url, CHECKOUT]);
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
  const inside = path.relative(web, base);
  if (inside.startsWith("..") || path.isAbsolute(inside)) {
    throw new Error(`${path.relative(web, from)} imports ${specifier}, outside the Pro web folder`);
  }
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

/** This checkout's info/exclude (worktrees and submodules keep it elsewhere), or null outside git. */
function excludePath() {
  try {
    const found = execFileSync("git", ["rev-parse", "--git-path", "info/exclude"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    return path.resolve(ROOT, found);
  } catch {
    return null;
  }
}

function exclude(files) {
  const excludeFile = excludePath();
  // Outside git (a source archive) nothing can be committed, so there is nothing to exclude.
  if (!excludeFile) return;
  fs.mkdirSync(path.dirname(excludeFile), { recursive: true });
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
    if (hasFileFence(fs.readFileSync(page, "utf8"))) {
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

  // The recorded gallery previews and share cards of Pro components (see PRO_MEDIA_FILES).
  for (const name of PRO_MEDIA_FILES) {
    const file = path.join(web, "lib", "pro", name);
    if (fs.existsSync(file)) files.add(file);
  }

  const sources = [...files].sort();
  // Check every target before copying anything, so a refusal leaves no Pro file behind. Unmount
  // has already run, so anything still at a target belongs to the site (tracked or not).
  for (const file of sources) {
    const target = path.relative(web, file).split(path.sep).join("/");
    if (!isMountTarget(target)) {
      throw new Error(`${target}: Pro files may only go under ${MOUNT_ROOTS.join(", ")}`);
    }
    if (fs.existsSync(path.join(ROOT, target)) || isTracked(target)) {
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
