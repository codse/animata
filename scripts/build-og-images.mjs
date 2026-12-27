// Generate the share cards (og:image, 1200x630) for component docs, category pages and the
// Components / Effects / Sections pages, upload them to Cloudflare R2
// via wrangler, and write the slug -> { url, hash } manifest (lib/og-manifest.json), which is
// committed. The card design lives in scripts/lib/og-template.mjs.
//
// Category cards show the category's newest component; group cards show a State picture.
// Each component card shows the component in its tray: a shot of its live gallery tile on the
// built site, taken at the tray's width, so it is framed the same way as in the gallery.
//
// Run this LOCALLY and look at the result before pushing; it is not part of `pnpm build` or CI.
// Unchanged cards are skipped via the hash recorded in the manifest.
//
//   pnpm exec playwright install chromium         # once, if Chromium is not installed
//   pnpm build                                    # build the site into ./out
//   pnpm og:build --only=<id|slug> --dry-run      # render to ./.og-out and look at it
//   pnpm og:build --only=<id|slug>                # upload to R2 + update lib/og-manifest.json
//   git add lib/og-manifest.json
//
// A full run (no --only) also prunes manifest entries whose doc no longer resolves. It exits
// non-zero if any card fails, and lists them as an --only= line to re-run.
//
// --no-upload writes ./.og-out/og/<key> (named by R2 key) and the manifest, for uploading by hand.
// --site renders the home card to ./.og-out/site.<theme>.<texture>.png; with upload it also sets
// ogImage in config/site.ts, which every page without its own card falls back to.
// --theme=light|dark picks the card theme (default light); --texture=plain|thread the tray.
//
// Keys are content-addressed: og/<cat>/<name>.<v>.<hash>.png. Any change to a card produces a new
// immutable URL that the CDN and social scrapers refetch. OG_VERSION (default v2) re-renders all.
//
// Auth: uploads shell out to wrangler; the token needs R2 Object Read & Write.
// Config (optional, read from .env / shell): R2_BUCKET (default "animata"),
// R2_PUBLIC_BASE (default "https://assets.animata.design").
//
// Pro components: build with Pro mounted (PRO_SOURCE=<Pro checkout> pnpm build) and keep PRO_SOURCE
// set for `pnpm og:build`. Pro entries are written to <Pro checkout>/web/lib/pro/og-manifest.json
// (commit them in the Pro repo), never to the public manifest.

import { execFile, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { chromium } from "playwright";
import sharp from "sharp";

import { cardTemplate, TEMPLATE_VERSION } from "./lib/og-template.mjs";
import { GPU_ARGS, previewServerPort, startSiteServer } from "./lib/preview-server.mjs";
import { mountedProPages, openManifests } from "./lib/pro-media.mjs";

const pexec = promisify(execFile);
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SITE_DIR = join(ROOT, "out");
const DOCS_JSON = join(ROOT, ".velite", "docs.json");
const MANIFEST = join(ROOT, "lib", "og-manifest.json");
const TAXONOMY = join(ROOT, "lib", "component-taxonomy.ts");
const OUT_DIR = join(ROOT, ".og-out");

// Load .env / .env.local for local runs (the shell still wins if a var is already set).
function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    const p = join(ROOT, file);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
      if (!m) continue;
      let val = m[2].trim();
      if (/^(".*"|'.*')$/.test(val)) val = val.slice(1, -1);
      if (process.env[m[1]] === undefined) process.env[m[1]] = val;
    }
  }
}
loadEnv();

const BUCKET = process.env.R2_BUCKET || "animata";
const PUBLIC_BASE = (process.env.R2_PUBLIC_BASE || "https://assets.animata.design").replace(
  /\/$/,
  "",
);
const WRANGLER = existsSync(join(ROOT, "node_modules", ".bin", "wrangler"))
  ? join(ROOT, "node_modules", ".bin", "wrangler")
  : "wrangler";

const args = process.argv.slice(2);
const arg = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const DRY_RUN = args.includes("--dry-run");
const NO_UPLOAD = args.includes("--no-upload");
const SITE = args.includes("--site");
const THEME = arg("theme") === "dark" ? "dark" : "light";
const TEXTURE = arg("texture") || "plain";
const ONLY = arg("only");
const ONLY_TERMS = ONLY
  ? ONLY.split(",")
      .map((s) => s.trim())
      .filter(Boolean)
  : null;
const CONCURRENCY = Number(process.env.OG_CONCURRENCY || 4);
const OG_VERSION = process.env.OG_VERSION || "v2";
const CLIP = { x: 0, y: 0, width: 1200, height: 630 };
// Gallery tiles are shot at the width of the card's panel. The preview area is 5:4, like the panel.
const TILE_WIDTH = 536;

const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));

/** Categories from lib/component-taxonomy.ts: "graphs" -> { title: "Charts", group, path }. */
function categoryInfo() {
  const source = readFileSync(TAXONOMY, "utf8");
  const info = {};
  for (const m of source.matchAll(
    /^\s*"?([\w-]+)"?: \{ title: "([^"]+)", group: "(\w+)", path: "([\w-]+)"(, animated: false)? \}/gm,
  ))
    info[m[1]] = { title: m[2], group: m[3], path: m[4], animated: !m[5] };
  return info;
}

// The group pages (/components, /effects, /sections) and the State picture each one shows.
const GROUPS = {
  components: { title: "Components", picture: "cursor" },
  effects: { title: "Effects", picture: "mark" },
  sections: { title: "Sections", picture: "bars" },
};

// Every page that gets its own card: component docs (/docs/<cat>/<name>) that embed a
// <ComponentPreview>, category pages (shown on /docs/<cat> and its browse page), and group pages.
function collectItems(all = false) {
  const docs = readJSON(DOCS_JSON);
  const categories = categoryInfo();
  const tracked = new Set(
    execSync("git ls-files content/docs", { cwd: ROOT, encoding: "utf8" })
      .split("\n")
      .filter(Boolean),
  );

  const pro = mountedProPages(ROOT);
  const components = [];
  const proComponents = [];
  for (const doc of docs) {
    if (!doc.published) continue;
    const parts = doc.slug.split("/").filter(Boolean); // ["docs","background","animated-beam"]
    if (parts.length !== 3 || parts[0] !== "docs") continue;
    const [, category, name] = parts;
    const page = `content/docs/${category}/${name}.mdx`;
    // Pro pages mounted by scripts/pro.mjs get their own card; other untracked pages are drafts.
    const isPro = Boolean(doc.pro) && pro.has(page);
    if (!tracked.has(page) && !isPro) continue;
    const storyId = /<ComponentPreview\s+name="([^"]+)"/.exec(doc.body || "")?.[1];
    if (!storyId || !categories[category]) continue;
    (isPro ? proComponents : components).push({
      kind: "component",
      pro: isPro,
      slug: doc.slug,
      key: `og/${category}/${name}`,
      category,
      categoryTitle: categories[category].title,
      animated: categories[category].animated,
      name,
      title: doc.title,
      storyId,
    });
  }

  // A category card shows its newest component's tile, by the dates in config/component-dates.json.
  const dates = readJSON(join(ROOT, "config", "component-dates.json"));
  const categoryItems = [];
  for (const [category, c] of Object.entries(categories)) {
    const members = components.filter((i) => i.category === category);
    const index = docs.find((d) => d.published && d.slug === `/docs/${category}`);
    if (!members.length || !index) continue;
    const lead = members.reduce((a, b) => ((dates[b.slug] ?? "") > (dates[a.slug] ?? "") ? b : a));
    categoryItems.push({
      kind: "category",
      slug: index.slug,
      key: `og/category/${category}`,
      category,
      categoryTitle: c.title,
      title: c.title,
      count: members.length,
      group: c.group,
      href: `/${c.group}/${c.path}`,
      storyId: lead.storyId,
      leadTitle: lead.title,
    });
  }

  // /components lists the whole library; /effects and /sections list their own group.
  const inGroup = (group, c) => group === "components" || c.group === group;
  const groupItems = Object.entries(GROUPS).map(([group, g]) => ({
    kind: "group",
    slug: `/${group}`,
    key: `og/group/${group}`,
    title: g.title,
    picture: g.picture,
    count: components.filter((i) => inGroup(group, categories[i.category])).length,
    categories: Object.values(categories).filter(
      (c) => inGroup(group, c) && components.some((i) => categories[i.category] === c),
    ).length,
  }));

  // Category and group cards count and show public components only, so they come out the same
  // whether or not the build has Pro.
  const items = [...components, ...proComponents, ...categoryItems, ...groupItems];
  return ONLY_TERMS && !all
    ? items.filter((i) => ONLY_TERMS.some((t) => i.slug.includes(t) || i.storyId?.includes(t)))
    : items;
}

const collectAll = () => collectItems(true);

function componentSources(item) {
  const [idPart] = item.storyId.split("--");
  const base = join(ROOT, "animata", item.category, idPart.slice(item.category.length + 1));
  return [".tsx", ".stories.tsx", ".css"].map((ext) => base + ext).filter((f) => existsSync(f));
}

function hashItem(item) {
  const h = createHash("sha256");
  h.update(
    `${TEMPLATE_VERSION}|${OG_VERSION}|${THEME}|${TEXTURE}|${item.title}|${item.categoryTitle}`,
  );
  h.update(`${item.kind}|${item.count ?? ""}|${item.categories ?? ""}|${item.picture ?? ""}`);
  h.update(`|${item.storyId ?? ""}|${item.leadTitle ?? ""}|${item.href ?? ""}`);
  if (item.pro) h.update("|pro");
  if (item.storyId) for (const file of componentSources(item)) h.update(readFileSync(file));
  return h.digest("hex").slice(0, 16);
}

/** Lines and labels for a card. `image` is the trimmed gallery tile, for cards that show one. */
function itemCard(item, image) {
  if (item.kind === "group")
    return {
      title: item.title,
      size: 96,
      lines: [
        { pre: "", strong: String(item.count), post: " animated components" },
        { pre: "In ", strong: String(item.categories), post: " categories" },
        { pre: "animata.design", strong: item.slug, post: "" },
      ],
      strip: [item.title, "animata.design"],
      picture: item.picture,
    };
  if (item.kind === "category")
    return {
      title: item.title,
      size: 96,
      lines: [
        {
          pre: "",
          strong: String(item.count),
          post: item.count === 1 ? " component" : " components",
        },
        { pre: "Newest: ", strong: item.leadTitle, post: "" },
        { pre: "animata.design", strong: item.href, post: "" },
      ],
      strip: [item.leadTitle, `${item.count} in ${item.title}`],
      image,
    };
  if (item.pro)
    return {
      title: item.title,
      lines: [
        { pre: item.animated ? "Animated " : "", strong: "React", post: " component" },
        { pre: "animata.design/docs/", strong: `${item.category}/${item.name}`, post: "" },
        { pre: "Part of Animata ", strong: "Pro", post: "" },
      ],
      strip: [item.categoryTitle, "Pro"],
      image,
    };
  return {
    title: item.title,
    lines: [
      { pre: item.animated ? "Animated " : "", strong: "React", post: " component" },
      { pre: "animata.design/r/", strong: `${item.category}/${item.name}`, post: ".json" },
      { pre: "Free and ", strong: "open source", post: "" },
    ],
    strip: [item.categoryTitle, "Preview"],
    image,
  };
}

/** The home page card: the State picture of the cursor. */
function siteCard() {
  return {
    title: "Ship faster.\nLook better.",
    size: 72,
    lines: [
      { pre: "Animated ", strong: "React", post: " components" },
      { pre: "Copy them into any project", strong: "", post: "" },
      { pre: "Free and ", strong: "open source", post: "" },
    ],
    strip: ["animata.design", "Components"],
    picture: "cursor",
  };
}

// The gallery with every tile live, at the filming width, for components without a current
// recording. One page serves every worker in turn.
async function openGallery(browser, port) {
  const context = await browser.newContext({
    viewport: { width: 1400, height: 1000 },
    deviceScaleFactor: 2,
    colorScheme: THEME,
  });
  await context.addInitScript((mode) => {
    localStorage.setItem("theme", mode);
    const mark = () => {
      if (document.documentElement) document.documentElement.dataset.livePreviews = "true";
    };
    mark();
    document.addEventListener("readystatechange", mark);
  }, THEME);
  // Examples link some images by absolute URL (lib/utils absoluteUrl), which points at the live
  // site or a dev server. Serve those from the export, so cards never depend on either.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const origins = [appUrl, "https://animata.design", "http://localhost:3000"].filter(Boolean);
  await context.route(
    (url) => origins.some((origin) => url.href.startsWith(`${origin}/`)),
    async (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      const file = join(SITE_DIR, path);
      if (file.startsWith(SITE_DIR) && existsSync(file) && statSync(file).isFile())
        return route.fulfill({ path: file });
      return route.continue();
    },
  );
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/components`, { waitUntil: "load" });
  await page.addStyleTag({
    content: `.collection-grid{grid-template-columns:repeat(auto-fill,${TILE_WIDTH}px)!important}
      .collection-stage{border-radius:0!important}`,
  });
  await page.mouse.move(0, 0);
  return page;
}

async function shootTile(gallery, storyId) {
  const tile = gallery.locator(`.example-frame[data-preview="${storyId}"]`).first();
  // The gallery loads tiles in pages as it scrolls; keep loading until this one is there.
  for (let i = 0; i < 60 && !(await tile.count()); i++) {
    await gallery.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await gallery.waitForTimeout(400);
  }
  if (!(await tile.count())) throw new Error("tile not in the gallery");
  await gallery.evaluate((s) => {
    document
      .querySelector(`.example-frame[data-preview="${s}"]`)
      ?.scrollIntoView({ block: "center" });
  }, storyId);
  await tile
    .locator(".example-canvas[data-settled]")
    .waitFor({ timeout: 15000 })
    .catch(() => {});
  // Let the example play into its resting state, as a reader would first see it.
  await gallery.waitForTimeout(2500);
  const box = await tile.boundingBox();
  if (!box) throw new Error("tile not on the page");
  // Measure on both sides of the shot, so a component that keeps moving (a cycling word) stays
  // inside the crop whichever frame the shot catches.
  const before = await tile.evaluate(inkBox);
  const png = await gallery.screenshot({ type: "png", clip: box, animations: "allow" });
  const after = await tile.evaluate(inkBox);
  return { png, ink: unionBox(before, after) };
}

// The box a tile's component paints in: the union of every element that paints something (text,
// media, a fill, a border or a shadow), clipped by overflow and by the tile. Runs in the page.
function inkBox(frame) {
  const t = frame.getBoundingClientRect();
  const canvas = frame.querySelector(".example-canvas") || frame;
  let l = Infinity,
    top = Infinity,
    r = -Infinity,
    b = -Infinity;
  for (const el of canvas.querySelectorAll("*")) {
    const st = getComputedStyle(el);
    if (st.visibility === "hidden" || Number(st.opacity) === 0) continue;
    const paints =
      /^(IMG|SVG|CANVAS|VIDEO|svg)$/.test(el.tagName) ||
      [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) ||
      !/rgba\(0, 0, 0, 0\)|transparent/.test(st.backgroundColor) ||
      st.backgroundImage !== "none" ||
      Number.parseFloat(st.borderTopWidth) > 0 ||
      st.boxShadow !== "none";
    if (!paints) continue;
    // Only the part left visible by ancestors that clip their overflow.
    const e = el.getBoundingClientRect();
    let [el0, et, er, eb] = [e.left, e.top, e.right, e.bottom];
    for (let p = el.parentElement; p && p !== frame; p = p.parentElement) {
      const ps = getComputedStyle(p);
      if (ps.overflowX === "visible" && ps.overflowY === "visible") continue;
      const c = p.getBoundingClientRect();
      if (ps.overflowX !== "visible") [el0, er] = [Math.max(el0, c.left), Math.min(er, c.right)];
      if (ps.overflowY !== "visible") [et, eb] = [Math.max(et, c.top), Math.min(eb, c.bottom)];
    }
    if (er - el0 < 1 || eb - et < 1) continue;
    l = Math.min(l, el0);
    top = Math.min(top, et);
    r = Math.max(r, er);
    b = Math.max(b, eb);
  }
  if (l === Infinity) return null;
  // Keep a little of the stage around it, for shadows.
  const bleed = 16;
  const x = Math.max(0, l - t.left - bleed);
  const y = Math.max(0, top - t.top - bleed);
  const w = Math.min(t.width, r - t.left + bleed) - x;
  const h = Math.min(t.height, b - t.top + bleed) - y;
  return { x, y, w, h };
}

function unionBox(a, b) {
  if (!a || !b) return a || b;
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
}

// One gallery page serves every worker, one tile at a time.
let galleryQueue = Promise.resolve();
async function panelImage(item, gallery) {
  const shoot = async () => shootTile(await gallery(), item.storyId);
  const shot = galleryQueue.then(shoot, shoot);
  galleryQueue = shot;
  const { png, ink } = await shot;
  return cropToContent(png, ink);
}

// Crop the tile to the component, so the tray can give it the same margin on every side. Shots
// are 2x, so the CSS size is half the pixel size. Surfaces that fill the tile keep all of it.
async function cropToContent(png, ink) {
  const { data, info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
  const px = (3 * info.width + 3) * info.channels;
  const bg = `#${[0, 1, 2].map((i) => data[px + i].toString(16).padStart(2, "0")).join("")}`;
  const box = ink
    ? {
        left: Math.round(ink.x * 2),
        top: Math.round(ink.y * 2),
        width: Math.min(info.width - Math.round(ink.x * 2), Math.round(ink.w * 2)),
        height: Math.min(info.height - Math.round(ink.y * 2), Math.round(ink.h * 2)),
      }
    : { left: 0, top: 0, width: info.width, height: info.height };
  const cut = await sharp(png).extract(box).png().toBuffer();
  return {
    src: `data:image/png;base64,${cut.toString("base64")}`,
    width: box.width / 2,
    height: box.height / 2,
    bg,
    // A surface that paints the whole tile (a background) fills the tray's panel edge to edge.
    fill: box.width >= info.width * 0.97 && box.height >= info.height * 0.97,
  };
}

// Captured at 2x for crisp text, then downscaled to 1200x630.
async function renderCard(page, card) {
  // The worker reuses its page: clear the last card's ready flag so this wait is for this card.
  await page.evaluate(() => {
    window.__ogReady = false;
  });
  await page.setContent(cardTemplate({ ...card, theme: THEME, texture: TEXTURE }), {
    waitUntil: "load",
  });
  await page.waitForFunction(() => window.__ogReady === true, null, { timeout: 20000 });
  const buf = await page.screenshot({ clip: CLIP, animations: "disabled", type: "png" });
  return sharp(buf)
    .resize(1200, 630, { fit: "fill" })
    .png({ compressionLevel: 9, effort: 10 })
    .toBuffer();
}

// Upload an object to R2 via wrangler (uses your wrangler auth; the token needs R2 write).
async function uploadToR2(key, buf, contentType) {
  const dir = mkdtempSync(join(tmpdir(), "og-"));
  const tmp = join(dir, "asset");
  writeFileSync(tmp, buf);
  try {
    await pexec(WRANGLER, [
      "r2",
      "object",
      "put",
      "--remote",
      `${BUCKET}/${key}`,
      "-f",
      tmp,
      "--ct",
      contentType,
      "--cc",
      "public,max-age=31536000,immutable",
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Fail before rendering anything if the fonts are missing or a real run has no wrangler auth.
async function preflight() {
  if (!existsSync(join(ROOT, "public", "og-fonts", "urbanist-latin-700-normal.woff2"))) {
    throw new Error("public/og-fonts/ missing: run `pnpm og:fonts:sync` after install.");
  }
  if (!DRY_RUN && !NO_UPLOAD) {
    try {
      await pexec(WRANGLER, ["whoami"]);
    } catch (err) {
      throw new Error(
        `wrangler auth check failed (\`wrangler whoami\`): ${err.message?.split("\n")[0]}. ` +
          "Run `wrangler login` (token needs R2 Object Read & Write), or pass --dry-run / --no-upload.",
      );
    }
  }
}

function writeManifestFile(manifest, items, save) {
  let pruned = 0;
  if (!ONLY_TERMS) {
    const live = new Set(items.map((i) => i.slug));
    for (const slug of Object.keys(manifest)) {
      if (!live.has(slug)) {
        delete manifest[slug];
        pruned++;
        console.log(`  pruned stale manifest entry ${slug}`);
      }
    }
  }
  const written = save(manifest);
  console.log(`OG: wrote ${written.join(", ")}`);
  if (written.length > 1) console.log("OG: commit the Pro entries in the Pro repo too.");
  return pruned;
}

async function main() {
  if (!existsSync(join(SITE_DIR, "components.html")) && !existsSync(join(SITE_DIR, "components")))
    throw new Error("out/ has no built site: run `pnpm build` first");
  await preflight();
  mkdirSync(OUT_DIR, { recursive: true });

  const server = await startSiteServer(SITE_DIR);
  const port = previewServerPort(server);
  const browser = await chromium.launch({ args: GPU_ARGS });
  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 2,
  });

  if (SITE) {
    const page = await context.newPage();
    const buf = await renderCard(page, siteCard());
    const name = `site.${THEME}.${TEXTURE}.png`;
    writeFileSync(join(OUT_DIR, name), buf);
    console.log(`OG: wrote .og-out/${name}`);
    if (!DRY_RUN && !NO_UPLOAD) {
      const siteFile = join(ROOT, "config", "site.ts");
      const source = readFileSync(siteFile, "utf8");
      if (!/ogImage: "[^"]*"/.test(source)) throw new Error("config/site.ts has no ogImage line");
      const key = `og/site.${OG_VERSION}.${createHash("sha256").update(buf).digest("hex").slice(0, 16)}.png`;
      await uploadToR2(key, buf, "image/png");
      const url = `${PUBLIC_BASE}/${key}`;
      const next = source.replace(/ogImage: "[^"]*"/, `ogImage: "${url}"`);
      if (next !== source) writeFileSync(siteFile, next);
      console.log(`OG: uploaded ${url} and set it as ogImage in config/site.ts`);
    }
    await browser.close();
    server.close();
    return;
  }

  const items = collectItems();
  console.log(
    `OG: ${items.length} card(s)${ONLY ? ` matching "${ONLY}"` : ""}${DRY_RUN ? " [dry-run]" : ""}`,
  );

  let galleryPage = null;
  const gallery = async () => (galleryPage ??= await openGallery(browser, port));
  // Pro cards are recorded in the Pro repo's manifest (scripts/lib/pro-media.mjs).
  const proSlugs = new Set(
    collectAll()
      .filter((i) => i.pro)
      .map((i) => i.slug),
  );
  const { entries: manifest, save } = openManifests(ROOT, MANIFEST, "og-manifest.json", (slug) =>
    proSlugs.has(slug),
  );
  let made = 0;
  let skipped = 0;
  const failedItems = [];

  const queue = [...items];
  const worker = async () => {
    const page = await context.newPage();
    while (queue.length) {
      const item = queue.shift();
      const hash = hashItem(item);
      if (!DRY_RUN && manifest[item.slug]?.hash === hash) {
        skipped++;
        continue;
      }
      try {
        let buf;
        for (let attempt = 0; ; attempt++) {
          try {
            const image = item.storyId ? await panelImage(item, gallery) : undefined;
            buf = await renderCard(page, itemCard(item, image));
            break;
          } catch (err) {
            if (attempt) throw err;
            console.warn(`  retry ${item.slug}: ${err.message?.split("\n")[0]}`);
          }
        }
        const key = `${item.key}.${OG_VERSION}.${hash}.png`;
        if (DRY_RUN) {
          const out = join(
            OUT_DIR,
            `${item.key.slice(3).replace(/\//g, "__")}.${THEME}.${TEXTURE}.png`,
          );
          writeFileSync(out, buf);
          console.log(`  rendered ${item.slug} -> ${out} (${(buf.length / 1024).toFixed(0)}KB)`);
        } else if (NO_UPLOAD) {
          const out = join(OUT_DIR, key);
          mkdirSync(dirname(out), { recursive: true });
          writeFileSync(out, buf);
          manifest[item.slug] = { url: `${PUBLIC_BASE}/${key}`, hash };
          console.log(`  wrote ${key} (local, upload pending)`);
        } else {
          await uploadToR2(key, buf, "image/png");
          manifest[item.slug] = { url: `${PUBLIC_BASE}/${key}`, hash };
          console.log(`  uploaded ${key}`);
        }
        made++;
      } catch (err) {
        failedItems.push(item.slug);
        console.warn(
          `  FAILED ${item.slug}: ${err.message?.split("\n")[0]} (falls back to og.png)`,
        );
      }
    }
    await page.close();
  };

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, items.length) }, worker));
  await browser.close();
  server.close();

  let pruned = 0;
  if (!DRY_RUN) pruned = writeManifestFile(manifest, items, save);
  console.log(
    `OG done: made ${made}, skipped ${skipped}, pruned ${pruned}, failed ${failedItems.length}`,
  );
  if (failedItems.length) {
    console.warn(`OG: re-run the failures with --only=${failedItems.join(",")}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
