// Pictures and loops the site's own pages use (blog posts, /pro). They live in the R2 bucket behind
// assets.animata.design, never in this repository, like the gallery previews and share cards.
//
//   1. Put the files in .site-media/ (ignored by git), named as pages refer to them:
//      .site-media/blog/<post>/<picture>.webp, .site-media/pro/...
//   2. pnpm media:upload [--only=blog/my-post] [--dry-run]
//   3. Commit lib/site-media.json. In code, use siteMedia("pro/..."). In a blog post, paste the
//      full address that the script prints.
//
// Each file is stored under a hash of its content, so a changed picture gets a new address and the
// old one keeps working for pages that still use it. Uploads go through Wrangler, so sign in first.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs, promisify } from "node:util";

const { values: args } = parseArgs({
  options: {
    only: { type: "string" },
    // Show the addresses without uploading or changing the list.
    "dry-run": { type: "boolean", default: false },
  },
});

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SOURCE = join(ROOT, ".site-media");
const MANIFEST = join(ROOT, "lib", "site-media.json");
const BUCKET = process.env.R2_BUCKET || "animata";
const PUBLIC_BASE = "https://assets.animata.design";
const TYPES = {
  ".avif": "image/avif",
  ".jpg": "image/jpeg",
  ".mp4": "video/mp4",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

const local = join(ROOT, "node_modules", ".bin", "wrangler");
const wrangler = existsSync(local) ? local : "wrangler";
const run = promisify(execFile);

if (!existsSync(SOURCE)) throw new Error("Nothing to upload: put the files in .site-media/ first.");
const files = readdirSync(SOURCE, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && TYPES[extname(entry.name)])
  .map((entry) => join(entry.parentPath, entry.name))
  .map((path) => ({ path, name: relative(SOURCE, path).split(sep).join("/") }))
  .filter(({ name }) => !args.only || name.startsWith(args.only))
  .sort((a, b) => a.name.localeCompare(b.name));

// The name becomes part of an address, so keep to characters that need no encoding there.
const unsafe = files.filter(({ name }) => !/^[\w./-]+$/.test(name));
if (unsafe.length)
  throw new Error(
    `Use only letters, numbers, dots, dashes and underscores: ${unsafe.map(({ name }) => name).join(", ")}`,
  );

const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, "utf8")) : {};
for (const { path, name } of files) {
  const hash = createHash("sha256").update(readFileSync(path)).digest("hex").slice(0, 16);
  const extension = extname(name);
  // Keep in step with siteMedia() in lib/site-media.ts.
  const key = `${name.slice(0, -extension.length)}.${hash}${extension}`;
  if (!args["dry-run"])
    await run(wrangler, [
      ...["r2", "object", "put", "--remote", `${BUCKET}/${key}`, "-f", path],
      ...["--ct", TYPES[extension], "--cc", "public,max-age=31536000,immutable"],
    ]);
  manifest[name] = hash;
  console.log(`${args["dry-run"] ? "listed  " : "uploaded"} ${PUBLIC_BASE}/${key}`);
}

if (!args["dry-run"]) {
  const sorted = Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b));
  writeFileSync(MANIFEST, `${JSON.stringify(Object.fromEntries(sorted), null, 2)}\n`);
}
