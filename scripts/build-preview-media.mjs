// Record the gallery's tile previews: film each component's live tile on the exported site, in
// light and dark, as a short looping MP4 plus a WebP poster. A component that moves on its own is
// filmed as it plays. One that moves only under the pointer is filmed with a drawn cursor playing
// a short choreography: the default glides to its first control and rests there, and
// config/preview-choreography.json can script moves and clicks per story. Previews are 5:4, so
// every recording is 800x640 and fits its tile exactly. Review contact-sheet.<theme>.png in
// ./.preview-out before uploading.
// Files are uploaded to Cloudflare R2 via wrangler and listed in lib/preview-media.json, which is
// committed. The gallery plays the recording and swaps in the live component under the pointer;
// a component with no entry stays live on screen, so a missing recording never breaks a tile.
//
// Run this LOCALLY and look at the output before uploading. It is not part of `pnpm build` or CI.
// Unchanged components are skipped: each entry's hash covers the component's source files, so
// only components that changed are filmed again.
//
// Requires: Playwright's chromium and `ffmpeg` on PATH. Fonts come from `public/fonts/atipo/`
// (local copies), since the font host does not serve localhost.
//
//   pnpm build                                     # exports the site to ./out
//   pnpm previews:build --only=<story|slug> --dry-run   # write ./.preview-out, no upload
//   pnpm previews:build --only=<story|slug>        # upload + update lib/preview-media.json
//   pnpm previews:build                            # every changed component; prunes removed ones
//   git add lib/preview-media.json
//
// Upload BEFORE deploying the manifest: an entry is used even if its files 404.
// Flags: --dry-run (no upload, no manifest), --no-upload (manifest + files in ./.preview-out for a
// manual sync to the bucket root), --force (film everything), --only=a,b (match story or slug).
// Config: R2_BUCKET (default "animata") from .env / shell, like og:build. To try recordings
// before uploading, serve ./.preview-out and build with NEXT_PUBLIC_PREVIEW_MEDIA_BASE pointing at it.

import { execFile, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { chromium } from "playwright";

import { previewServerPort, startSiteServer } from "./lib/preview-server.mjs";

const pexec = promisify(execFile);
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT_SITE = join(ROOT, "out");
const DOCS_JSON = join(ROOT, ".velite", "docs.json");
const MANIFEST = join(ROOT, "lib", "preview-media.json");
const OUT_DIR = join(ROOT, ".preview-out");

for (const file of [".env.local", ".env"]) {
  const p = join(ROOT, file);
  if (!existsSync(p)) continue;
  for (const line of readFileSync(p, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)$/.exec(line);
    if (m && process.env[m[1]] === undefined)
      process.env[m[1]] = m[2].trim().replace(/^(['"])(.*)\1$/, "$2");
  }
}

const BUCKET = process.env.R2_BUCKET || "animata";
const WRANGLER = existsSync(join(ROOT, "node_modules", ".bin", "wrangler"))
  ? join(ROOT, "node_modules", ".bin", "wrangler")
  : "wrangler";

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const NO_UPLOAD = DRY_RUN || args.includes("--no-upload");
const FORCE = args.includes("--force");
const ONLY = args
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",")
  .filter(Boolean);

// Bump to film everything again, e.g. after changing the tile size or the encoding.
const RECORDING_VERSION = "4";
const THEMES = ["light", "dark"];
const VIEWPORT = { width: 1440, height: 900 };
// Tiles are filmed 400px wide at 2x. The preview area is 5:4 (styles/library.css), so every
// recording is 800x640 and fits every tile exactly, at any width.
const TILE_WIDTH = 400;
const SCALE = 2;
const SETTLE_MS = 1200;
const RECORD_MS = 3500;
// Filming is frame by frame: the page's clock (timers, animation frames, Date and
// performance.now, via Playwright's clock) and every CSS/WAAPI animation are paused, then moved
// forward exactly one frame before each capture. Every frame is real however slow the machine.
const FPS = 60;
const FRAME_MS = 1000 / FPS;
const CHOREOGRAPHY = join(ROOT, "config", "preview-choreography.json");

const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));

/** Same rule as lib/component-preview.tsx's storyIdToPath, without the category list. */
function storyFiles(story) {
  const [idPart] = story.split("--");
  const files = [];
  const dir = join(ROOT, "animata");
  for (const category of readdirSync(dir)) {
    if (!idPart.startsWith(`${category}-`)) continue;
    const base = join(dir, category, idPart.slice(category.length + 1));
    for (const ext of [".tsx", ".stories.tsx", ".css"])
      if (existsSync(base + ext)) files.push(base + ext);
  }
  return files;
}

/** Published components and the story their gallery tile shows (lib/component-library.ts). */
function collectItems() {
  const tracked = new Set(
    execSync("git ls-files content/docs", { cwd: ROOT, encoding: "utf8" })
      .split("\n")
      .filter(Boolean),
  );
  const items = new Map();
  for (const doc of readJSON(DOCS_JSON)) {
    if (!doc.published) continue;
    const parts = doc.slug.split("/").filter(Boolean);
    if (parts.length !== 3 || parts[0] !== "docs") continue;
    if (!tracked.has(`content/docs/${parts[1]}/${parts[2]}.mdx`)) continue;
    const story = /<ComponentPreview\s+name=["']([^"']+)/.exec(doc.body || "")?.[1];
    if (story) items.set(story, { story, slug: doc.slug, files: storyFiles(story) });
  }
  return [...items.values()];
}

function hashItem(item) {
  const h = createHash("sha256");
  h.update(`${RECORDING_VERSION}|${item.story}|${TILE_WIDTH}@${SCALE}`);
  h.update(JSON.stringify(item.plan ?? null));
  for (const file of item.files) h.update(readFileSync(file));
  return h.digest("hex").slice(0, 16);
}

const keyFor = (story, theme, hash, ext) => `previews/${story}.${theme}.${hash}.${ext}`;

async function uploadToR2(key, file, contentType) {
  await pexec(WRANGLER, [
    "r2",
    "object",
    "put",
    "--remote",
    `${BUCKET}/${key}`,
    "-f",
    file,
    "--ct",
    contentType,
    "--cc",
    "public,max-age=31536000,immutable",
  ]);
}

/** Open the gallery with every tile forced live, and load every page of it. */
async function openGallery(browser, port, theme) {
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: SCALE,
    colorScheme: theme,
    reducedMotion: "no-preference",
  });
  await context.addInitScript(
    ({ mode }) => {
      localStorage.setItem("theme", mode);
      const mark = () => {
        if (document.documentElement) document.documentElement.dataset.livePreviews = "true";
      };
      mark();
      document.addEventListener("readystatechange", mark);
    },
    { mode: theme },
  );
  await context.clock.install();
  const page = await context.newPage();
  await page.goto(`http://127.0.0.1:${port}/components`, { waitUntil: "load" });
  // Every tile at the filming width. The preview area is 5:4, so the height follows.
  await page.addStyleTag({
    content: `.collection-grid{grid-template-columns:repeat(auto-fill,${TILE_WIDTH}px)!important}
      #preview-cursor{position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;
      width:22px;height:22px;transform-origin:3px 2px;transition:scale 120ms ease-out}
      #preview-cursor[data-down]{scale:.82}
      html[data-filming] .example-frame:not([data-filming]) .example-canvas{display:none}`,
  });
  await page.mouse.move(0, 0);
  let count = 0;
  for (let i = 0; i < 40; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(400);
    const next = await page.locator(".example-frame[data-preview]").count();
    if (next === count && i > 2) break;
    count = next;
  }
  return { context, page };
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const OUTSIDE = [1.12, 1.08];

/**
 * The default pass for a component that only moves when pointed at: glide in from the corner to
 * the first control (or the center), rest, drift a little, and leave the way it came. Starting
 * and ending outside the tile makes the loop seamless.
 */
async function defaultSteps(tile) {
  const target = await tile.evaluate((frame) => {
    const box = frame.getBoundingClientRect();
    const control = frame.querySelector(
      ".example-canvas :is(button, a[href], input, textarea, select, [role=button], [role=tab])",
    );
    const rect = control?.getBoundingClientRect();
    if (!rect || rect.width < 1) return [0.5, 0.5];
    return [
      (rect.left + rect.width / 2 - box.left) / box.width,
      (rect.top + rect.height / 2 - box.top) / box.height,
    ];
  });
  const [x, y] = target;
  return [
    { to: target, ms: 900 },
    { wait: 1100 },
    { to: [x + 0.08, y - 0.05], ms: 600 },
    { wait: 500 },
    { to: OUTSIDE, ms: 800 },
    { wait: 400 },
  ];
}

/** Where a step points, in page pixels: tile fractions, or the center of a selector in the tile. */
async function resolvePoint(tile, box, to) {
  if (Array.isArray(to)) return [box.x + to[0] * box.width, box.y + to[1] * box.height];
  const target = await tile.locator(`.example-canvas ${to}`).first().boundingBox();
  if (!target) throw new Error(`choreography target not found: ${to}`);
  return [target.x + target.width / 2, target.y + target.height / 2];
}

/** The pointer the recording shows. Playwright's mouse is invisible, so this follows it. */
async function showCursor(page, visible) {
  await page.evaluate((show) => {
    let cursor = document.getElementById("preview-cursor");
    if (!cursor) {
      cursor = document.createElement("div");
      cursor.id = "preview-cursor";
      cursor.innerHTML =
        '<svg viewBox="0 0 22 22" width="22" height="22"><path d="M3 2l14 10.2-6.3 1.1 3.9 6.6-2.6 1.5-3.9-6.7L3 19.3z" fill="#111" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      document.documentElement.append(cursor);
      const el = cursor;
      addEventListener(
        "mousemove",
        (event) => {
          el.style.translate = `${event.clientX - 3}px ${event.clientY - 2}px`;
        },
        true,
      );
      addEventListener("mousedown", () => el.setAttribute("data-down", ""), true);
      addEventListener("mouseup", () => el.removeAttribute("data-down"), true);
    }
    cursor.style.display = show ? "block" : "none";
  }, visible);
}

/**
 * Turn a choreography into a timeline in page time: pointer glides, presses and releases.
 * Targets are resolved up front, so each frame only has to look up where the pointer is.
 */
async function timeline(tile, box, steps, start) {
  const moves = [];
  const presses = [];
  let t = 0;
  let from = start;
  for (const step of steps) {
    if (step.wait) t += step.wait;
    if (step.to) {
      const to = await resolvePoint(tile, box, step.to);
      const ms = step.ms ?? 700;
      moves.push({ from, to, t0: t, t1: t + ms });
      from = to;
      t += ms;
    }
    if (step.click) {
      presses.push({ down: t, up: t + 110 });
      t += 110;
    }
  }
  const pointAt = (time) => {
    let point = start;
    for (const move of moves) {
      if (time < move.t0) break;
      const k = ease(Math.min(1, (time - move.t0) / (move.t1 - move.t0)));
      point = [
        move.from[0] + (move.to[0] - move.from[0]) * k,
        move.from[1] + (move.to[1] - move.from[1]) * k,
      ];
    }
    return point;
  };
  const pressedAt = (time) => presses.some((p) => time >= p.down && time < p.up);
  return { duration: t, pointAt, pressedAt };
}

/**
 * Hold every CSS and WAAPI animation at the page's current time. Style is flushed first, so a
 * transition that the last pointer event started exists before it is held. Animations already
 * running when filming starts keep their progress; ones that start during filming start at zero,
 * since they were created in this frame.
 */
function holdAnimations(page, time) {
  return page.evaluate(
    ({ now, first }) => {
      document.body.getBoundingClientRect();
      for (const animation of document.getAnimations()) {
        if (animation.__filmStart === undefined) {
          animation.__filmStart = first ? now - (animation.currentTime ?? 0) : now;
          animation.pause();
        }
        animation.currentTime = now - animation.__filmStart;
      }
    },
    { now: time, first: time === 0 },
  );
}

function releaseAnimations(page) {
  return page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.__filmStart === undefined) continue;
      animation.__filmStart = undefined;
      animation.play();
    }
  });
}

/**
 * Film one tile. A component that moves on its own is filmed as it plays. One that sits still is
 * filmed with the pointer performing its choreography (config/preview-choreography.json) or the
 * default pass. Returns timed PNG frames and whether anything moved.
 */
async function filmTile(page, story, plan) {
  const tile = page.locator(`.example-frame[data-preview="${story}"]`).first();
  await page.mouse.move(0, 0);
  await page.evaluate((s) => {
    document
      .querySelector(`.example-frame[data-preview="${s}"]`)
      ?.scrollIntoView({ block: "center" });
  }, story);
  await tile
    .locator(".example-canvas[data-framed]")
    .waitFor({ timeout: 15000 })
    .catch(() => {});
  await page.waitForTimeout(SETTLE_MS);
  const box = await tile.boundingBox();
  if (!box) throw new Error("tile not on the page");

  const hash = (f) => createHash("md5").update(f).digest("hex");
  let steps = plan?.steps ?? null;
  if (!steps && plan?.cursor !== false) {
    const probe = new Set();
    for (let i = 0; i < 6; i++) {
      probe.add(hash(await tile.screenshot({ type: "png" })));
      await page.waitForTimeout(100);
    }
    if (probe.size <= 2) steps = await defaultSteps(tile);
  }

  const frames = [];
  const start = await resolvePoint(tile, box, OUTSIDE);
  const script = steps ? await timeline(tile, box, steps, start) : null;
  const duration = script ? script.duration : RECORD_MS;
  await page.evaluate((s) => {
    document.documentElement.dataset.filming = s;
    document.querySelector(`.example-frame[data-preview="${s}"]`).dataset.filming = "";
  }, story);
  if (script) {
    await showCursor(page, true);
    await page.mouse.move(...start);
  }
  // A moment ahead, since page time keeps running until the pause lands.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 200);
  let pressed = false;
  try {
    for (let f = 0; f * FRAME_MS <= duration; f++) {
      const time = f * FRAME_MS;
      if (f > 0) await page.clock.runFor(FRAME_MS);
      if (script) {
        await page.mouse.move(...script.pointAt(time));
        const press = script.pressedAt(time);
        if (press !== pressed) await (press ? page.mouse.down() : page.mouse.up());
        pressed = press;
      }
      await holdAnimations(page, time);
      frames.push({ png: await tile.screenshot({ type: "png", animations: "allow" }), at: time });
    }
  } finally {
    await releaseAnimations(page);
    await page.clock.resume();
    await showCursor(page, false);
    await page.evaluate(() => {
      delete document.documentElement.dataset.filming;
      for (const el of document.querySelectorAll(".example-frame[data-filming]"))
        delete el.dataset.filming;
    });
  }
  await page.mouse.move(0, 0);
  const unique = new Set(frames.map((f) => hash(f.png)));
  // A settling entrance can fool the probe; if nothing moved after all, use the pointer.
  if (unique.size <= 2 && !steps && plan?.cursor !== false && !plan?.retried)
    return filmTile(page, story, { ...plan, steps: await defaultSteps(tile), retried: true });
  if (process.env.PREVIEW_DEBUG_DIR) {
    mkdirSync(process.env.PREVIEW_DEBUG_DIR, { recursive: true });
    for (const [i, { png }] of frames.entries())
      writeFileSync(join(process.env.PREVIEW_DEBUG_DIR, `${String(i).padStart(4, "0")}.png`), png);
  }
  if (process.env.PREVIEW_DEBUG)
    console.log(
      `  ${frames.length} frames, ${unique.size} distinct, ${frames.at(-1)?.at.toFixed(0)}ms page time`,
    );
  return { frames, moving: unique.size > 2, cursor: Boolean(steps) };
}

async function encodePoster(png, file) {
  const dir = mkdtempSync(join(tmpdir(), "preview-"));
  try {
    writeFileSync(join(dir, "still.png"), png);
    await pexec("ffmpeg", [
      ...["-y", "-loglevel", "error", "-i", join(dir, "still.png")],
      ...["-c:v", "libwebp", "-quality", "80", file],
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Encode frames captured one per 1/60s of page time as a 60fps loop. */
async function encodeVideo(frames, file) {
  const dir = mkdtempSync(join(tmpdir(), "preview-"));
  try {
    for (const [i, { png }] of frames.entries())
      writeFileSync(join(dir, `f${String(i).padStart(4, "0")}.png`), png);
    await pexec("ffmpeg", [
      ...["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "f%04d.png")],
      ...["-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p"],
      ...["-c:v", "libx264", "-crf", "26", "-preset", "slow", "-movflags", "+faststart", "-an"],
      file,
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** One image per theme with every poster from this run, for reviewing before upload. */
async function contactSheet(theme, posters) {
  if (!posters.length) return;
  const dir = mkdtempSync(join(tmpdir(), "preview-"));
  try {
    for (const [i, poster] of posters.entries())
      await pexec("ffmpeg", [
        ...["-y", "-loglevel", "error", "-i", poster],
        ...["-vf", "scale=320:-2", join(dir, `p${String(i).padStart(4, "0")}.png`)],
      ]);
    const columns = Math.min(8, posters.length);
    const rows = Math.ceil(posters.length / columns);
    const sheet = join(OUT_DIR, `contact-sheet.${theme}.png`);
    await pexec("ffmpeg", [
      ...["-y", "-loglevel", "error", "-framerate", "1", "-i", join(dir, "p%04d.png")],
      ...["-vf", `pad=iw+8:ih+8:4:4:gray,tile=${columns}x${rows}`],
      ...["-frames:v", "1", sheet],
    ]);
    console.log(`contact sheet: ${sheet}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  if (!existsSync(join(OUT_SITE, "components.html")))
    throw new Error("No exported site in ./out. Run `pnpm build` first.");
  if (!existsSync(DOCS_JSON)) throw new Error("No .velite/docs.json. Run `pnpm build` first.");
  await pexec("ffmpeg", ["-version"]).catch(() => {
    throw new Error("ffmpeg is not on PATH.");
  });

  const manifest = existsSync(MANIFEST) ? readJSON(MANIFEST) : {};
  const plans = existsSync(CHOREOGRAPHY) ? readJSON(CHOREOGRAPHY) : {};
  const all = collectItems().map((item) => ({ ...item, plan: plans[item.story] }));
  const items = ONLY
    ? all.filter((i) => ONLY.some((t) => i.story.includes(t) || i.slug.includes(t)))
    : all;
  const todo = items
    .map((item) => ({ ...item, hash: hashItem(item) }))
    .filter((item) => FORCE || manifest[item.story]?.hash !== item.hash);
  console.log(`${todo.length} of ${items.length} components to film`);

  const server = await startSiteServer(OUT_SITE);
  const port = previewServerPort(server);
  // CHROMIUM_PATH points at a browser other than the one Playwright installed.
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const results = new Map(todo.map((item) => [item.story, { item, moving: false, files: [] }]));
  const failed = [];
  try {
    for (const theme of THEMES) {
      const { context, page } = await openGallery(browser, port, theme);
      for (const item of todo) {
        const result = results.get(item.story);
        try {
          const { frames, moving, cursor } = await filmTile(page, item.story, item.plan);
          const poster = join(OUT_DIR, keyFor(item.story, theme, item.hash, "webp"));
          const video = join(OUT_DIR, keyFor(item.story, theme, item.hash, "mp4"));
          mkdirSync(join(OUT_DIR, "previews"), { recursive: true });
          // A loop's poster is a frame with the pointer at rest on the demo, or the middle frame;
          // a still is the settled last frame.
          const at = cursor ? 0.4 : 0.5;
          const still = moving ? frames[Math.floor(frames.length * at)] : frames.at(-1);
          await encodePoster(still.png, poster);
          await encodeVideo(frames, video);
          result.moving ||= moving;
          result.files.push({ theme, poster, video });
          console.log(
            `${theme} ${item.story} ${moving ? (cursor ? "loop+cursor" : "loop") : "still"}`,
          );
        } catch (error) {
          failed.push(item.story);
          console.error(`fail ${theme} ${item.story}: ${error.message}`);
        }
      }
      await context.close();
      await contactSheet(
        theme,
        [...results.values()].flatMap((r) =>
          r.files.filter((f) => f.theme === theme).map((f) => f.poster),
        ),
      );
    }
  } finally {
    await browser.close();
    server.close();
  }

  for (const story of new Set(failed)) results.delete(story);
  for (const { item, moving, files } of results.values()) {
    if (files.length !== THEMES.length) continue;
    if (!NO_UPLOAD) {
      for (const { poster, video } of files) {
        await uploadToR2(poster.slice(OUT_DIR.length + 1), poster, "image/webp");
        if (moving) await uploadToR2(video.slice(OUT_DIR.length + 1), video, "video/mp4");
      }
    }
    manifest[item.story] = { hash: item.hash, video: moving };
  }
  // A full run drops components that are no longer published.
  if (!ONLY)
    for (const story of Object.keys(manifest))
      if (!all.some((i) => i.story === story)) delete manifest[story];

  if (!DRY_RUN) {
    const sorted = Object.fromEntries(
      Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)),
    );
    writeFileSync(MANIFEST, `${JSON.stringify(sorted, null, 2)}\n`);
    console.log(`wrote ${MANIFEST}`);
  } else console.log(`dry run: files in ${OUT_DIR}, manifest unchanged`);
  if (failed.length) {
    console.error(
      `\n${new Set(failed).size} failed. Re-run with --only=${[...new Set(failed)].join(",")}`,
    );
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
