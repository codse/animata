// Record the gallery's tile previews: film each component's live tile on the exported site, in
// light and dark, as a 60fps looping MP4 plus a WebP poster (shown while the video loads and
// with reduced motion). Filming is frame by frame: the page clock and every animation are paused
// and stepped 1/60s per capture, so every frame is real however slow the machine. A component
// that moves on its own is filmed as it plays. One that moves only under the pointer is filmed
// with a drawn cursor playing a choreography: by default it glides to the first control, rests,
// and leaves; config/preview-choreography.json can script moves, clicks, drags, scrolls and
// typing per story (see timeline() for the steps), turn the pointer off ("cursor": false), keep
// only the settled image ("still": true), or film a self-moving loop for longer ("ms": 10000, one
// full cycle, so the loop is seamless). Previews
// are 5:4, so every recording is 800x640 and fits its tile exactly.
//
// The gallery plays the recording and swaps in the live component under the pointer. A
// component with no entry in lib/preview-media.json stays live, so a missing recording never
// breaks a tile. Run this LOCALLY; it is not part of `pnpm build` or CI. Unchanged components are
// skipped: each entry's hash covers the component's source files and its choreography.
//
// Requires: Playwright's chromium and `ffmpeg` on PATH. Fonts come from `public/fonts/atipo/`
// (local copies), since the font host does not serve localhost.
//
//   pnpm build                                     # exports the site to ./out
//   pnpm previews:build [--only=<story|slug>,...]  # film changed components into ./.preview-out
//   pnpm previews:review                           # mark each take "Looks good" or note a fix
//   pnpm previews:build --upload [--skip=a,b]      # upload takes marked "Looks good" + update the manifest
//   git add lib/preview-media.json
//
//   pnpm previews:build --check                    # list components whose take is out of date
//   pnpm previews:build --prune                    # after deploying, delete takes the site dropped
//   pnpm previews:build --accept [--only=a,b]      # keep the current takes after a source change
//                                                  # that does not change how the tile looks
//
// Upload BEFORE deploying the manifest: an entry is used even if its files 404. Flags: --force
// (film unchanged components too), --only=a,b (match story or slug), --jobs=N (tiles filmed at
// once; default a third of the CPU cores, up to 4), --upload --no-upload (write
// the manifest only, after syncing ./.preview-out/previews to the bucket by hand).
// Config: R2_BUCKET (default "animata") from .env / shell, like og:build. To try recordings
// before uploading, serve ./.preview-out and build with NEXT_PUBLIC_PREVIEW_MEDIA_BASE pointing at it.
//
// Pro components: build with Pro mounted (PRO_SOURCE=<Pro checkout> pnpm build) and keep PRO_SOURCE
// set for `pnpm previews:build`. Pro entries are written to <Pro checkout>/web/lib/pro/preview-media.json
// (commit them in the Pro repo), never to the public manifest.

import { execFile, execSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { chromium } from "playwright";
import { GPU_ARGS, previewServerPort, startSiteServer } from "./lib/preview-server.mjs";
import { mountedProPages, openManifests } from "./lib/pro-media.mjs";

const pexec = promisify(execFile);
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT_SITE = join(ROOT, "out");
const DOCS_JSON = join(ROOT, ".velite", "docs.json");
const MANIFEST = join(ROOT, "lib", "preview-media.json");
const OUT_DIR = join(ROOT, ".preview-out");
const RUN = join(OUT_DIR, "run.json");
// Takes an upload replaced. They stay in the bucket until the site that stops using them is
// deployed; `--prune` deletes them then.
const SUPERSEDED = join(OUT_DIR, "superseded.json");
// Components whose code changed since their take was filmed, written by `--check --write-stale`
// during the site build. The gallery shows those live instead of an out-of-date loop.
const STALE = join(ROOT, ".preview-stale.json");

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
const UPLOAD = args.includes("--upload");
const CHECK = args.includes("--check");
const WRITE_STALE = args.includes("--write-stale");
const PRUNE = args.includes("--prune");
const ACCEPT = args.includes("--accept");
// Upload every take in the run, not only those marked "Looks good" on the review page.
const ALL = args.includes("--all");
// Verdicts from the review page (pnpm previews:review).
const NOTES = join(ROOT, ".preview-review", "notes.json");
const NO_UPLOAD = args.includes("--no-upload");
const SKIP = args
  .find((a) => a.startsWith("--skip="))
  ?.slice(7)
  .split(",")
  .filter(Boolean);
const FORCE = args.includes("--force");
// Tiles film in parallel, each worker in its own gallery page. Frames are stepped on a paused
// clock, so a busy machine films slower but never changes a take.
const JOBS = Math.max(
  1,
  Number(args.find((a) => a.startsWith("--jobs="))?.slice(7)) ||
    Math.min(4, Math.floor(availableParallelism() / 3)) ||
    1,
);
const ONLY = args
  .find((a) => a.startsWith("--only="))
  ?.slice(7)
  .split(",")
  .filter(Boolean);

// Bump to film everything again, e.g. after changing the tile size or the encoding.
const RECORDING_VERSION = "6";
const THEMES = process.env.PREVIEW_THEMES
  ? process.env.PREVIEW_THEMES.split(",")
  : ["light", "dark"];
const VIEWPORT = { width: 1440, height: 900 };
// Tiles are filmed 400px wide at 2x. The preview area is 5:4 (styles/library.css), so every
// recording is 800x640 and fits every tile exactly, at any width.
const TILE_WIDTH = 400;
const SCALE = 2;
const SETTLE_MS = 1200;
const RECORD_MS = 4000;
// An entrance counts as finished once nothing has changed for this long, or at the cap.
const ENTRANCE_SETTLED_MS = 400;
const ENTRANCE_MAX_MS = 4000;
// Filming is frame by frame: the page's clock (timers, animation frames, Date and
// performance.now, via Playwright's clock) and every CSS/WAAPI animation are paused, then moved
// forward exactly one frame before each capture. Every frame is real however slow the machine.
const FPS = 60;
const FRAME_MS = 1000 / FPS;
const CHOREOGRAPHY = join(ROOT, "config", "preview-choreography.json");

const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));

// Choreography for every story: config/preview-choreography.json, plus the Pro components' plans
// (web/lib/pro/preview-choreography.json in the Pro repo, mounted at lib/pro/) when Pro is mounted.
const PRO_CHOREOGRAPHY = join(ROOT, "lib", "pro", "preview-choreography.json");
function readPlans() {
  const plans = existsSync(CHOREOGRAPHY) ? readJSON(CHOREOGRAPHY) : {};
  const pro = existsSync(PRO_CHOREOGRAPHY) ? readJSON(PRO_CHOREOGRAPHY) : {};
  return { ...plans, ...pro };
}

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

/**
 * Published components and the story their gallery tile shows (lib/component-library.ts): pages
 * this repository tracks, plus Pro pages when scripts/pro.mjs has mounted them (item.pro).
 */
function collectItems() {
  const tracked = new Set(
    execSync("git ls-files content/docs", { cwd: ROOT, encoding: "utf8" })
      .split("\n")
      .filter(Boolean),
  );
  const pro = mountedProPages(ROOT);
  const items = new Map();
  for (const doc of readJSON(DOCS_JSON)) {
    if (!doc.published) continue;
    const parts = doc.slug.split("/").filter(Boolean);
    if (parts.length !== 3 || parts[0] !== "docs") continue;
    const page = `content/docs/${parts[1]}/${parts[2]}.mdx`;
    const isPro = Boolean(doc.pro) && pro.has(page);
    // Untracked pages are work-in-progress drafts, unless they are mounted Pro pages.
    if (!tracked.has(page) && !isPro) continue;
    const story = /<ComponentPreview\s+name=["']([^"']+)/.exec(doc.body || "")?.[1];
    if (story) items.set(story, { story, slug: doc.slug, files: storyFiles(story), pro: isPro });
  }
  return [...items.values()];
}

/**
 * lib/preview-media.json, merged with the Pro components' entries when Pro is mounted. save()
 * writes Pro stories back to the Pro repo's web/lib/pro/preview-media.json. `known` names stories
 * already known to be Pro (takes recorded as Pro), whatever the docs say now.
 */
function openManifest(known = new Set()) {
  const mounted = mountedProPages(ROOT).size > 0;
  let proStories;
  return openManifests(ROOT, MANIFEST, "preview-media.json", (story) => {
    if (known.has(story)) return true;
    // Without Pro mounted there are no Pro pages to find, and no docs needed to look.
    if (!mounted) return false;
    proStories ??= new Set(
      collectItems()
        .filter((i) => i.pro)
        .map((i) => i.story),
    );
    return proStories.has(story);
  });
}

// A take's hash covers the story's source files and its choreography. A fix that changes a take
// from elsewhere (the tile's framing in lib/component-preview-layout.ts, gallery CSS, or this
// recorder) does not change it, and an unchanged hash keeps the old file name, which browsers and
// the CDN cache for a year. So with such a fix, add or raise "rev" in that story's choreography
// entry; with a recorder change that alters every take, raise RECORDING_VERSION instead.
function hashItem(item) {
  const h = createHash("sha256");
  h.update(`${RECORDING_VERSION}|${item.story}|${TILE_WIDTH}@${SCALE}`);
  h.update(JSON.stringify(item.plan ?? null));
  for (const file of item.files) h.update(readFileSync(file));
  return h.digest("hex").slice(0, 16);
}

// The source hash a manifest entry's take matches. It is the file hash unless --accept kept the
// take through a source change that does not change how the tile looks (a type-only edit, say).
const sourceOf = (entry) => entry?.source ?? entry?.hash;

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
      // Page time is paused and stepped, but the document timeline keeps real time. An animation
      // whose start is set in page time (as motion does to sync its WAAPI animations) would look
      // long finished and vanish in one frame, so set its progress from page time instead.
      const startTime = Object.getOwnPropertyDescriptor(Animation.prototype, "startTime");
      Object.defineProperty(Animation.prototype, "startTime", {
        configurable: true,
        get() {
          return startTime.get.call(this);
        },
        set(value) {
          if (value === null) startTime.set.call(this, value);
          else this.currentTime = Math.max(0, performance.now() - value);
        },
      });
    },
    { mode: theme },
  );
  // Examples link some images by absolute URL (lib/utils absoluteUrl), which points at the live
  // site or a dev server. Serve those from the export, so recordings never depend on either.
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  const siteOrigins = [appUrl, "https://animata.design", "http://localhost:3000"].filter(Boolean);
  await context.route(
    (url) => siteOrigins.some((origin) => url.href.startsWith(`${origin}/`)),
    async (route) => {
      const path = decodeURIComponent(new URL(route.request().url()).pathname);
      const file = join(OUT_SITE, path);
      if (file.startsWith(OUT_SITE) && existsSync(file) && statSync(file).isFile())
        return route.fulfill({ path: file });
      return route.continue();
    },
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
      html[data-filming] .example-frame:not([data-filming]) .example-canvas{display:none}
      /* Film square corners: the tile rounds the video itself, and a rounded take would carry the
         page color into its corners as a light fringe. */
      .collection-stage{border-radius:0!important}`,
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
// A hand moves fast early and slows into its target, landing slightly past it on long moves.
const reach = (t, overshoot) => {
  const k = 1 - (1 - t) ** 3;
  return k + overshoot * Math.sin(Math.PI * k) * k * k;
};
// "Outside the tile" in a choreography: the pointer enters and leaves from off the tile. Each
// story gets its own entry and exit edges, so the gallery's cursors don't all come from one corner.
const OUTSIDE = [1.12, 1.08];
const isOutside = ([x, y]) => x < -0.04 || x > 1.04 || y < -0.04 || y > 1.04;

/** A small seeded random source, so a story's pointer moves the same way every take. */
function seeded(text) {
  let a = 0;
  for (const char of text) a = (Math.imul(a ^ char.charCodeAt(0), 2654435761) >>> 0) + 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A point just off one edge of the tile, in tile fractions. */
function offEdge(random, edge) {
  const along = 0.2 + random() * 0.6;
  const out = 1.1 + random() * 0.06;
  return [
    [-(out - 1), along],
    [out, along],
    [along, out],
    [0.55 + random() * 0.5, out],
  ][edge];
}

/**
 * The default pass for a component that only moves when pointed at: glide in from the corner to
 * the first control (or the center), press it if it is a button, tab or toggle, rest, drift a
 * little, and leave. Every take starts from a fresh mount, so a press never carries into the
 * next loop.
 */
async function defaultSteps(tile) {
  const { target, clickable } = await tile.evaluate((frame) => {
    const box = frame.getBoundingClientRect();
    const control = frame.querySelector(
      ".example-canvas :is(button, a[href], input, textarea, select, summary, [role=button], [role=tab], [role=switch], [role=checkbox])",
    );
    const rect = control?.getBoundingClientRect();
    if (!rect || rect.width < 1) return { target: [0.5, 0.5], clickable: false };
    return {
      target: [
        (rect.left + rect.width / 2 - box.left) / box.width,
        (rect.top + rect.height / 2 - box.top) / box.height,
      ],
      // Text fields and links only get a hover; buttons, tabs and toggles get pressed.
      clickable: control.matches(
        "button, summary, [role=button], [role=tab], [role=switch], [role=checkbox]",
      ),
    };
  });
  const [x, y] = target;
  return [
    { to: target, ms: 900 },
    { wait: 500 },
    ...(clickable ? [{ click: true }, { wait: 1100 }] : [{ wait: 600 }]),
    { to: [x + 0.08, y - 0.05], ms: 600 },
    { wait: 400 },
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
 * Turn a choreography into a timeline in page time. Targets are resolved up front, so each frame
 * only has to look up where the pointer is, whether it is pressed, how far the wheel has turned,
 * and which keys are due. Steps, in order:
 *   { "to": [x, y] | "selector", "ms": 700 }   glide there (tile fractions, or an element's center)
 *   { "wait": 400 }                           rest
 *   { "click": true }                         press and release where the pointer is
 *   { "drag": [x, y] | "selector", "ms": 700 } press, glide there, release
 *   { "scroll": 240, "ms": 900 }              turn the wheel by that many pixels (negative: up)
 *   { "type": "hello", "ms": 90 }             type the text, one key every `ms`
 *   { "key": "Enter" }                        press one key
 * Drag and click press with the pointer; scroll and keys go to what is under it or focused.
 */
async function timeline(tile, box, steps, start, random, exit) {
  const moves = [];
  const presses = [];
  const wheels = [];
  const keys = [];
  let t = 0;
  let from = start;
  const glide = async (target, ms) => {
    const to = await resolvePoint(
      tile,
      box,
      Array.isArray(target) && isOutside(target) ? exit : target,
    );
    // Hands travel in slight arcs, never ruler-straight, and take a little more or less time.
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const length = Math.hypot(dx, dy);
    const bend = (random() < 0.5 ? -1 : 1) * (0.06 + random() * 0.12) * length;
    const control = [
      from[0] + dx / 2 + (-dy / (length || 1)) * bend,
      from[1] + dy / 2 + (dx / (length || 1)) * bend,
    ];
    const overshoot = length > 140 ? 0.02 + random() * 0.03 : 0;
    const time = Math.round(ms * (0.88 + random() * 0.24));
    moves.push({ from, to, control, overshoot, t0: t, t1: t + time });
    from = to;
    t += time;
  };
  for (const step of steps) {
    if (step.wait) t += step.wait;
    if (step.to) await glide(step.to, step.ms ?? 700);
    if (step.click) {
      const hold = 85 + Math.round(random() * 60);
      presses.push({ down: t, up: t + hold });
      t += hold;
    }
    if (step.drag) {
      const down = t;
      t += 120;
      await glide(step.drag, step.ms ?? 700);
      t += 80;
      presses.push({ down, up: t });
    }
    if (step.scroll) {
      const ms = step.ms ?? 900;
      wheels.push({ dy: step.scroll, t0: t, t1: t + ms });
      t += ms;
    }
    if (step.type) {
      const ms = step.ms ?? 90;
      for (const char of step.type) {
        keys.push({ at: t, text: char });
        t += ms;
      }
    }
    if (step.key) {
      keys.push({ at: t, key: step.key });
      t += 120;
    }
  }
  // A resting hand is never perfectly still: a slow drift of about a pixel.
  const phase = [random() * 6.28, random() * 6.28, random() * 6.28];
  const drift = (time) => [
    0.7 * Math.sin(time / 610 + phase[0]) + 0.3 * Math.sin(time / 230 + phase[1]),
    0.6 * Math.sin(time / 540 + phase[2]) + 0.3 * Math.sin(time / 190 + phase[0]),
  ];
  const pointAt = (time) => {
    let point = start;
    for (const move of moves) {
      if (time < move.t0) break;
      const p = Math.min(1, (time - move.t0) / (move.t1 - move.t0));
      const k = reach(p, move.overshoot);
      // Quadratic curve through the arc's control point, extended past 1 for the overshoot.
      const b = (a, c, z) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * c + k * k * z;
      point = [
        b(move.from[0], move.control[0], move.to[0]),
        b(move.from[1], move.control[1], move.to[1]),
      ];
    }
    const [jx, jy] = drift(time);
    return [point[0] + jx, point[1] + jy];
  };
  const pressedAt = (time) => presses.some((p) => time >= p.down && time < p.up);
  // How far the wheel has turned by this time, eased like a trackpad flick.
  const wheelAt = (time) =>
    wheels.reduce(
      (sum, w) =>
        time < w.t0 ? sum : sum + w.dy * ease(Math.min(1, (time - w.t0) / (w.t1 - w.t0))),
      0,
    );
  // Keys due after `after` and up to `time`.
  const keysIn = (after, time) => keys.filter((k) => k.at > after && k.at <= time);
  return { duration: t, pointAt, pressedAt, wheelAt, keysIn };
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
        if (animation.__filmDone) continue;
        const at = now - animation.__filmStart;
        const end = animation.effect?.getComputedTiming().endTime;
        // A held animation never finishes by itself, and code awaiting `finished` would stall.
        if (typeof end === "number" && Number.isFinite(end) && at >= end) {
          animation.__filmDone = true;
          animation.finish();
        } else animation.currentTime = at;
      }
    },
    // Every take starts from a fresh mount, so every animation found is new.
    { now: time, first: false },
  );
}

function releaseAnimations(page) {
  return page.evaluate(() => {
    for (const animation of document.getAnimations()) {
      if (animation.__filmStart === undefined) continue;
      animation.__filmStart = undefined;
      if (animation.__filmDone) continue;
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
  // The gallery loads 24 tiles at a time as it scrolls; keep loading until this one is there.
  for (let i = 0; i < 60 && !(await tile.count()); i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
  }
  if (!(await tile.count())) throw new Error("tile not in the gallery");
  await page.mouse.move(0, 0);
  await page.evaluate((s) => {
    document
      .querySelector(`.example-frame[data-preview="${s}"]`)
      ?.scrollIntoView({ block: "center" });
  }, story);
  // Wait until the tile has taken its framing samples: a re-frame during the take would shift
  // the example mid-loop.
  await tile
    .locator(".example-canvas[data-settled]")
    .waitFor({ timeout: 15000 })
    .catch(() => {});
  await page.waitForTimeout(SETTLE_MS);
  const box = await tile.boundingBox();
  // Capture the tile's area of the page directly. A locator screenshot first waits for the
  // element to be stable, which can time out on a constantly moving or paused-clock page.
  const shoot = () => page.screenshot({ type: "png", clip: box, animations: "allow" });
  if (!box) throw new Error("tile not on the page");

  const hash = (f) => createHash("md5").update(f).digest("hex");
  let steps = plan?.steps ?? null;
  if (!steps && plan?.cursor !== false && !plan?.still) {
    const probe = new Set();
    for (let i = 0; i < 6; i++) {
      probe.add(hash(await shoot()));
      await page.waitForTimeout(100);
    }
    if (probe.size <= 2) steps = await defaultSteps(tile);
  }

  const frames = [];
  // Each story enters from its own edge and leaves by another, the same way every take.
  const random = seeded(story);
  // A plan can name its edges ("left", "right" or "bottom") when the demo reads in one direction.
  const EDGES = { left: 0, right: 1, bottom: 2 };
  const seededEntry = [0, 1, 2, 3, 3, 1][Math.floor(random() * 6)];
  const seededExit = (seededEntry + 1 + Math.floor(random() * 3)) % 4;
  const entryEdge = EDGES[plan?.enter] ?? seededEntry;
  const exitEdge = EDGES[plan?.exit] ?? seededExit;
  const start = await resolvePoint(tile, box, offEdge(random, entryEdge));
  const exit = offEdge(random, exitEdge);
  const script = steps ? await timeline(tile, box, steps, start, random, exit) : null;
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
  // Start the example over, so the take opens on its entrance.
  await page.evaluate((s) => {
    window.dispatchEvent(new CustomEvent("preview:remount", { detail: s }));
  }, story);
  // Let React commit the fresh mount before the first frame.
  await page.waitForTimeout(80);
  // The remount loads the example's images again; film once they are decoded, or the first
  // frames (and the poster) show empty boxes. Page time is paused, so nothing plays meanwhile.
  await Promise.race([
    page
      .evaluate(
        (s) =>
          Promise.all(
            [...document.querySelectorAll(`.example-frame[data-preview="${s}"] img`)].map((img) =>
              img.complete && img.naturalWidth ? null : img.decode().catch(() => {}),
            ),
          ),
        story,
      )
      .catch(() => {}),
    new Promise((resolve) => setTimeout(resolve, 8000)),
  ]);
  let pressed = false;
  let wheeled = 0;
  const pageY = await page.evaluate(() => window.scrollY);
  // A component that moves on its own plays for RECORD_MS. One that waits for the pointer plays
  // its entrance until it settles, then the pointer's choreography.
  let entranceEnd = script ? null : 0;
  let still = 0;
  try {
    for (let f = 0; ; f++) {
      const time = f * FRAME_MS;
      if (
        entranceEnd === null &&
        (still * FRAME_MS >= ENTRANCE_SETTLED_MS || time >= ENTRANCE_MAX_MS)
      )
        entranceEnd = time;
      const end = script ? (entranceEnd ?? Infinity) + script.duration : (plan?.ms ?? RECORD_MS);
      if (time > end) break;
      if (f > 0) await page.clock.runFor(FRAME_MS);
      if (script && entranceEnd !== null) {
        const local = time - entranceEnd;
        await page.mouse.move(...script.pointAt(local));
        const press = script.pressedAt(local);
        if (press !== pressed) await (press ? page.mouse.down() : page.mouse.up());
        pressed = press;
        const turned = Math.round(script.wheelAt(local));
        if (turned !== wheeled) {
          await page.mouse.wheel(0, turned - wheeled);
          wheeled = turned;
          // A wheel over something that cannot scroll moves the gallery; keep the tile in place.
          await page.evaluate((y) => window.scrollY !== y && window.scrollTo(0, y), pageY);
        }
        for (const key of script.keysIn(local - FRAME_MS, local))
          await (key.text ? page.keyboard.type(key.text) : page.keyboard.press(key.key));
      }
      await holdAnimations(page, time);
      const png = await shoot();
      const previous = frames.at(-1)?.png;
      still = previous && Buffer.compare(previous, png) === 0 ? still + 1 : 0;
      frames.push({ png, at: time });
    }
  } finally {
    if (pressed) await page.mouse.up();
    await releaseAnimations(page);
    await page.clock.resume();
    await showCursor(page, false);
    // Close anything a press opened, such as a menu or dialog, before the next tile.
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      delete document.documentElement.dataset.filming;
      for (const el of document.querySelectorAll(".example-frame[data-filming]"))
        delete el.dataset.filming;
    });
  }
  await page.mouse.move(0, 0);
  const unique = new Set(frames.map((f) => hash(f.png)));
  // A settling entrance can fool the probe; if nothing moved after all, use the pointer.
  if (unique.size <= 2 && !steps && plan?.cursor !== false && !plan?.still && !plan?.retried)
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
      // Tuned for flat UI: about 30% smaller than the defaults at the same quality.
      ...["-c:v", "libx264", "-crf", "30", "-preset", "veryslow", "-tune", "animation"],
      ...["-movflags", "+faststart", "-an"],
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

  const { entries: manifest } = openManifest();
  const plans = readPlans();
  // A component with a composed screenshot shows that, so there is nothing to film.
  const all = collectItems()
    .filter((item) => !manifest[item.story]?.composed)
    .map((item) => ({ ...item, plan: plans[item.story] }));
  const items = ONLY
    ? all.filter((i) => ONLY.some((t) => i.story.includes(t) || i.slug.includes(t)))
    : all;
  const todo = items
    .map((item) => ({ ...item, hash: hashItem(item) }))
    .filter((item) => FORCE || sourceOf(manifest[item.story]) !== item.hash);
  console.log(`${todo.length} of ${items.length} components to film`);

  // The hash covers the sources on disk, but the browser films ./out. A source edited after the
  // last build would be filmed from the old export under the new hash, so stop and ask for a build.
  const built = join(OUT_SITE, "index.html");
  if (todo.length) {
    if (!existsSync(built)) throw new Error("No exported site in ./out. Run `pnpm build` first.");
    const exportedAt = statSync(built).mtimeMs;
    const newer = todo.filter((item) => item.files.some((f) => statSync(f).mtimeMs > exportedAt));
    if (newer.length)
      throw new Error(
        `Changed since the last build: ${newer.map((i) => i.story).join(", ")}. Run \`pnpm build\` first.`,
      );
  }

  const server = await startSiteServer(OUT_SITE);
  const port = previewServerPort(server);
  // CHROMIUM_PATH points at a browser other than the one Playwright installed.
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    // A wheel turn lands at once, so each frame shows exactly where the scroll should be.
    args: ["--disable-smooth-scrolling", ...GPU_ARGS],
  });
  const results = new Map(todo.map((item) => [item.story, { item, files: [] }]));
  const failed = [];
  // New takes are encoded into a staging folder and only move into previews/ once every theme
  // succeeded, so a take that fails halfway (even a --force re-film under the same hash) never
  // touches the earlier take's files.
  const STAGE = join(OUT_DIR, "staging");
  rmSync(STAGE, { recursive: true, force: true });
  mkdirSync(join(STAGE, "previews"), { recursive: true });
  mkdirSync(join(OUT_DIR, "previews"), { recursive: true });
  try {
    for (const theme of THEMES) {
      const queue = [...todo];
      const filmNext = async (page) => {
        for (let item = queue.shift(); item; item = queue.shift()) {
          const result = results.get(item.story);
          try {
            const take = await filmTile(page, item.story, item.plan);
            const { frames, cursor } = take;
            // `"still": true` asks for the settled image only, for demos with nothing to show in motion.
            const moving = take.moving && !item.plan?.still;
            const poster = join(OUT_DIR, keyFor(item.story, theme, item.hash, "webp"));
            const video = join(OUT_DIR, keyFor(item.story, theme, item.hash, "mp4"));
            const staged = {
              poster: join(STAGE, keyFor(item.story, theme, item.hash, "webp")),
              video: join(STAGE, keyFor(item.story, theme, item.hash, "mp4")),
            };
            // A loop's poster is a frame with the pointer at rest on the demo, or the middle frame;
            // a still is the settled last frame.
            const at = cursor ? 0.4 : 0.5;
            const still = moving ? frames[Math.floor(frames.length * at)] : frames.at(-1);
            await encodePoster(still.png, staged.poster);
            if (moving) await encodeVideo(frames, staged.video);
            result.files.push({ theme, poster, video, moving, staged });
            console.log(
              `${theme} ${item.story} ${moving ? (cursor ? "loop+cursor" : "loop") : "still"}`,
            );
          } catch (error) {
            failed.push(item.story);
            console.error(`fail ${theme} ${item.story}: ${error.message}`);
          }
        }
      };
      const workers = Math.min(JOBS, todo.length);
      console.log(`${theme}: filming with ${workers} worker${workers === 1 ? "" : "s"}`);
      await Promise.all(
        Array.from({ length: workers }, async () => {
          const { context, page } = await openGallery(browser, port, theme);
          try {
            await filmNext(page);
          } finally {
            await context.close();
          }
        }),
      );
      await contactSheet(
        theme,
        [...results.values()].flatMap((r) =>
          r.files.filter((f) => f.theme === theme).map((f) => f.staged.poster),
        ),
      );
    }
  } finally {
    await browser.close();
    server.close();
  }

  for (const story of new Set(failed)) results.delete(story);
  // A run limited with --only adds to the last run, so re-filming a few components keeps the rest
  // of the review and the upload list.
  const previous = ONLY && existsSync(RUN) ? readJSON(RUN) : null;
  const run = previous ?? { full: !ONLY, items: {} };
  for (const { item, files } of results.values()) {
    if (files.length !== THEMES.length) continue;
    // Every theme of the new take is encoded, so the earlier take's files (any hash) go now and the
    // staged ones take their place. A take that failed in any theme leaves the earlier one, files
    // and run entry, in place.
    for (const name of readdirSync(join(OUT_DIR, "previews")))
      if (name.startsWith(`${item.story}.`)) rmSync(join(OUT_DIR, "previews", name));
    for (const f of files) {
      renameSync(f.staged.poster, f.poster);
      if (f.moving) renameSync(f.staged.video, f.video);
    }
    // The manifest has one video flag for both themes, so a take that moved in only one theme
    // ships as a still rather than pointing the other theme at a video that does not exist.
    const video = files.every((f) => f.moving);
    if (!video && files.some((f) => f.moving))
      console.warn(`${item.story} moved in only one theme; using posters only`);
    run.items[item.story] = {
      hash: item.hash,
      video,
      // Kept with the take, so an upload without Pro mounted can never file it as public.
      ...(item.pro ? { pro: true } : {}),
      files: files.map(({ theme, poster, video: mp4 }) => ({
        theme,
        poster: poster.slice(OUT_DIR.length + 1),
        video: mp4.slice(OUT_DIR.length + 1),
      })),
    };
  }
  rmSync(STAGE, { recursive: true, force: true });
  writeFileSync(RUN, `${JSON.stringify(run, null, 2)}\n`);
  writeReview(run, failed);
  console.log(`\nReview: ${join(OUT_DIR, "review.html")}`);
  console.log(
    "Mark each take on the review page (pnpm previews:review), then upload the good ones:",
  );
  console.log("  pnpm previews:build --upload [--skip=<story,...>]");
  if (failed.length) {
    console.error(
      `\n${new Set(failed).size} failed. Re-run with --only=${[...new Set(failed)].join(",")}`,
    );
    process.exitCode = 1;
  }
}

/** Upload a reviewed run to R2 and record it in lib/preview-media.json. */
async function upload() {
  if (!existsSync(RUN)) throw new Error("Nothing to upload. Run `pnpm previews:build` first.");
  const run = readJSON(RUN);
  const recordedPro = new Set(
    Object.entries(run.items)
      .filter(([, entry]) => entry.pro)
      .map(([story]) => story),
  );
  const { entries: manifest, save, isPro, proMounted } = openManifest(recordedPro);
  const superseded = existsSync(SUPERSEDED) ? readJSON(SUPERSEDED) : [];
  // Only takes marked "Looks good" on the review page, on that exact take, go up. With no notes
  // yet, nothing is approved.
  const notes = existsSync(NOTES) ? readJSON(NOTES) : {};
  const approved = (story, entry) =>
    ALL || (notes[story]?.status === "ok" && notes[story].hash === entry.hash);
  // The manifest serves both themes, so a take filmed in one theme only cannot go up.
  const complete = (entry) =>
    ["light", "dark"].every((t) => entry.files.some((f) => f.theme === t));
  const plans = readPlans();
  let sources;
  const currentSource = (story) => {
    sources ??= new Map(
      collectItems().map((item) => [item.story, hashItem({ ...item, plan: plans[item.story] })]),
    );
    return sources.get(story);
  };
  let count = 0;
  const held = [];
  const partial = [];
  const needsPro = [];
  for (const [story, entry] of Object.entries(run.items)) {
    if (SKIP?.includes(story)) continue;
    // The story got a composed screenshot after this take was filmed.
    if (manifest[story]?.composed) continue;
    if (entry.pro && !proMounted) {
      needsPro.push(story);
      continue;
    }
    if (!complete(entry)) {
      partial.push(story);
      continue;
    }
    if (!approved(story, entry)) {
      held.push(story);
      continue;
    }
    if (!NO_UPLOAD) {
      for (const { poster, video } of entry.files) {
        await uploadToR2(poster, join(OUT_DIR, poster), "image/webp");
        if (entry.video) await uploadToR2(video, join(OUT_DIR, video), "video/mp4");
      }
    }
    const old = manifest[story];
    if (old && old.hash !== entry.hash)
      superseded.push({ story, ...old, ...(entry.pro || isPro(story) ? { pro: true } : {}) });
    manifest[story] = { hash: entry.hash, video: entry.video };
    // Uploading the same take again keeps the source hash that --accept recorded for it, unless
    // the sources are back to the ones the take was filmed from.
    if (old?.hash === entry.hash && old.source && currentSource(story) !== entry.hash)
      manifest[story].source = old.source;
    count++;
  }
  // A full run drops components that are no longer published.
  if (run.full) {
    const published = new Set(collectItems().map((i) => i.story));
    for (const story of Object.keys(manifest))
      if (!published.has(story)) {
        superseded.push({ story, ...manifest[story], ...(isPro(story) ? { pro: true } : {}) });
        delete manifest[story];
      }
  }
  if (!NO_UPLOAD && superseded.length)
    writeFileSync(SUPERSEDED, `${JSON.stringify(superseded, null, 2)}\n`);
  const written = save(manifest);
  console.log(
    `${NO_UPLOAD ? "recorded" : "uploaded"} ${count} components; wrote ${written.join(", ")}`,
  );
  if (written.length > 1) console.log("Commit the Pro entries in the Pro repo too.");
  if (held.length)
    console.log(`${held.length} not yet marked "Looks good" were held back: ${held.join(", ")}`);
  if (partial.length)
    console.log(`${partial.length} filmed in one theme only were held back: ${partial.join(", ")}`);
  if (needsPro.length)
    console.log(
      `${needsPro.length} Pro takes were held back; mount Pro (PRO_SOURCE) to upload them: ${needsPro.join(", ")}`,
    );
  if (superseded.length)
    console.log(
      `${superseded.length} earlier takes stay in the bucket; once this manifest is deployed, run pnpm previews:build --prune`,
    );
}

/**
 * Compare every published component with the manifest. Stale ones changed since their take
 * was filmed; missing ones were never filmed. Both show live in the gallery until filmed.
 */
function check() {
  if (!existsSync(DOCS_JSON)) throw new Error("No .velite/docs.json. Run `pnpm velite` first.");
  const { entries: manifest } = openManifest();
  const plans = readPlans();
  const stale = [];
  const missing = [];
  for (const item of collectItems()) {
    const entry = manifest[item.story];
    if (entry?.composed) continue;
    if (!entry) missing.push(item.story);
    else if (sourceOf(entry) !== hashItem({ ...item, plan: plans[item.story] }))
      stale.push(item.story);
  }
  if (WRITE_STALE) writeFileSync(STALE, `${JSON.stringify(stale.sort())}\n`);
  const annotate = process.env.GITHUB_ACTIONS === "true";
  for (const story of stale)
    console.log(
      annotate
        ? `::warning title=Preview out of date::${story} changed since its gallery preview was filmed; it shows live until filmed again (pnpm previews:build --only=${story}).`
        : `stale    ${story}`,
    );
  if (!annotate) for (const story of missing) console.log(`missing  ${story}`);
  console.log(
    `${stale.length} out of date, ${missing.length} not filmed. Film them with pnpm previews:build.`,
  );
}

/**
 * Keep the current takes of stale components (all, or those in --only) by recording their new
 * source hash in the manifest. The file names stay the same, so nothing is filmed or uploaded.
 * Use it only when the change does not alter how the tile looks.
 */
function accept() {
  if (!existsSync(DOCS_JSON)) throw new Error("No .velite/docs.json. Run `pnpm velite` first.");
  const { entries: manifest, save } = openManifest();
  const plans = readPlans();
  let count = 0;
  for (const item of collectItems()) {
    const entry = manifest[item.story];
    if (!entry || entry.composed) continue;
    if (ONLY && !ONLY.some((t) => item.story.includes(t) || item.slug.includes(t))) continue;
    const source = hashItem({ ...item, plan: plans[item.story] });
    if (sourceOf(entry) === source) continue;
    manifest[item.story] = { hash: entry.hash, video: entry.video };
    if (source !== entry.hash) manifest[item.story].source = source;
    console.log(`accepted ${item.story}`);
    count++;
  }
  const written = save(manifest);
  console.log(`kept ${count} takes; wrote ${written.join(", ")}`);
}

/** Delete takes from the bucket that the deployed manifest no longer uses. */
async function prune() {
  if (!existsSync(SUPERSEDED)) {
    console.log("Nothing to prune.");
    return;
  }
  const { entries: manifest, proMounted } = openManifest();
  const used = new Set(Object.entries(manifest).map(([story, e]) => `${story}.${e.hash}`));
  let count = 0;
  const left = [];
  const deferred = [];
  for (const entry of readJSON(SUPERSEDED)) {
    const { story, hash, video } = entry;
    // A rollback can bring an old take back; never delete one the manifest uses.
    if (used.has(`${story}.${hash}`)) continue;
    // Without Pro mounted its manifest is unknown, so Pro takes wait for a run that has it.
    if (entry.pro && !proMounted) {
      deferred.push(entry);
      continue;
    }
    let ok = true;
    for (const theme of ["light", "dark"]) {
      for (const ext of video ? ["webp", "mp4"] : ["webp"]) {
        const key = `${BUCKET}/${keyFor(story, theme, hash, ext)}`;
        try {
          await pexec(WRANGLER, ["r2", "object", "delete", "--remote", key]);
        } catch (error) {
          // Already gone counts as deleted; anything else stays queued for the next prune.
          if (/not ?found|NoSuchKey|404/i.test(`${error.message}${error.stderr ?? ""}`)) continue;
          ok = false;
          console.error(`could not delete ${key}: ${error.message}`);
        }
      }
    }
    if (ok) count++;
    else left.push(entry);
  }
  const keep = [...left, ...deferred];
  if (keep.length) writeFileSync(SUPERSEDED, `${JSON.stringify(keep, null, 2)}\n`);
  else rmSync(SUPERSEDED);
  console.log(`pruned ${count} earlier takes`);
  if (deferred.length)
    console.log(`${deferred.length} Pro takes kept for a prune with Pro mounted (PRO_SOURCE)`);
  if (left.length) {
    console.error(`${left.length} could not be deleted; run --prune again to retry them`);
    process.exitCode = 1;
  }
}

const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * A local page for checking a run before upload: every component's loop and poster in light
 * and dark, side by side at tile size, with file sizes and warnings. Ticking components builds
 * the commands to film them again or to upload the rest.
 */
function writeReview(run, failed) {
  const kb = (file) => Math.round(readFileSync(join(OUT_DIR, file)).length / 1024);
  const cards = Object.entries(run.items)
    .map(([story, entry]) => {
      const sizes = entry.files.map((f) => kb(entry.video ? f.video : f.poster));
      const warnings = [
        !entry.video && "still (no motion found)",
        Math.max(...sizes) > 150 && "large file",
      ].filter(Boolean);
      const tiles = entry.files
        .map(
          (f, i) =>
            `<figure class="tile ${f.theme}">${
              entry.video
                ? `<video src="${f.video}" poster="${f.poster}" muted loop playsinline autoplay></video>`
                : `<img src="${f.poster}" alt="">`
            }<figcaption>${f.theme} · ${sizes[i]} KB</figcaption></figure>`,
        )
        .join("");
      return `<article data-story="${escapeHtml(story)}"><header><label><input type="checkbox"> ${escapeHtml(
        story,
      )}</label>${warnings.map((w) => `<span class="warn">${w}</span>`).join("")}</header><div class="pair">${tiles}</div></article>`;
    })
    .join("\n");
  const failures = [...new Set(failed)].map((s) => `<li>${escapeHtml(s)}</li>`).join("");
  writeFileSync(
    join(OUT_DIR, "review.html"),
    `<!doctype html><meta charset="utf-8"><title>Preview review</title>
<style>
:root{color-scheme:light dark;font:14px/1.4 system-ui,sans-serif}
body{margin:0;padding:16px 16px 96px;background:Canvas;color:CanvasText}
h1{font-size:18px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(560px,1fr));gap:16px}
article{border:1px solid color-mix(in srgb,CanvasText 15%,transparent);border-radius:12px;padding:12px}
article:has(input:checked){outline:2px solid #e5484d}
header{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;font-family:ui-monospace,monospace}
.warn{background:#ffcc00;color:#111;border-radius:6px;padding:1px 6px;font-size:12px}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}figure{margin:0}
.tile video,.tile img{display:block;width:100%;aspect-ratio:5/4;border-radius:10px;background:#888}
figcaption{font-size:12px;opacity:.7;margin-top:4px}
footer{position:fixed;inset:auto 0 0;padding:12px 16px;background:Canvas;border-top:1px solid color-mix(in srgb,CanvasText 15%,transparent)}
code{display:block;font-size:12px;user-select:all;margin:2px 0}
</style>
<h1>${Object.keys(run.items).length} recorded · tick any that need filming again</h1>
${failures ? `<p>Failed: <ul>${failures}</ul></p>` : ""}
<div class="grid">${cards}</div>
<footer><div>Film again: <code id="refilm">nothing ticked</code></div><div>Upload the rest: <code id="upload">pnpm previews:build --upload</code></div></footer>
<script>
const update = () => {
  const ticked = [...document.querySelectorAll("article:has(input:checked)")].map((a) => a.dataset.story);
  document.getElementById("refilm").textContent = ticked.length ? "pnpm previews:build --force --only=" + ticked.join(",") : "nothing ticked";
  document.getElementById("upload").textContent = "pnpm previews:build --upload" + (ticked.length ? " --skip=" + ticked.join(",") : "");
};
document.addEventListener("change", update);
</script>
`,
  );
}

const command = CHECK ? check : ACCEPT ? accept : PRUNE ? prune : UPLOAD ? upload : main;
Promise.resolve()
  .then(command)
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
