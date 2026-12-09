#!/usr/bin/env node
/**
 * Site benchmark: measures first loads and in-app navigation of a static build.
 *
 *   node scripts/bench/site-bench.mjs --dir=out --label=next --runs=5
 *
 * The same script runs against any static output folder, so two builds of the site can be
 * compared on the same machine, pages and network profiles. It serves the folder itself with
 * Brotli compression (as the host does), blocks every request that leaves localhost (fonts,
 * ads, analytics) so third parties do not add noise, and writes a JSON report to
 * .bench/<label>.json.
 *
 * First loads (empty cache, one fresh browser context per run):
 *   TTFB, FCP, LCP, CLS, TBT, load event, requests, bytes over the wire, JavaScript bytes.
 * Navigation (page A loaded, then a sidebar link to page B):
 *   click to new content, with and without a short hover first; long tasks; bytes fetched;
 *   whether the sidebar and the sponsor rail stayed mounted (same DOM node) or were rebuilt.
 * Interaction:
 *   Guide to Source tab switch on a component page, as the Event Timing duration (INP-style).
 */
import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import http from "node:http";
import path from "node:path";
import { brotliCompressSync, constants } from "node:zlib";
import { chromium } from "playwright";

const arg = (name, fallback) => {
  const hit = process.argv.find((a) => a.startsWith(`--${name}=`));
  return hit ? hit.slice(name.length + 3) : fallback;
};

const DIR = path.resolve(arg("dir", "out"));
const LABEL = arg("label", "site");
const RUNS = Number(arg("runs", 5));
const PORT = Number(arg("port", 4310));
const ONLY = arg("only", ""); // "load", "nav" or "inp"
const FROM = arg("from", ""); // only navigation pairs that start at this path
const SIDEBAR = arg("sidebar", "#library-navigation");
const RAIL = arg("rail", ".workbench-rail");

// Pages chosen to cover each kind of page: the home page, the gallery, a light component page,
// two heavy ones (long source, many code blocks) and a prose page.
const LOAD_PAGES = [
  "/",
  "/components",
  "/docs/text/counter",
  "/docs/image/glass-bubble",
  "/docs/card/card-stack",
  "/docs/changelog",
];

// Each pair is a sidebar click from the first page to the second.
// Pairs stay inside one category, so the target link is on screen on phones too (the category
// strip) without opening the menu. The last pair starts from the gallery.
const NAV_PAIRS = [
  ["/docs/text/counter", "/docs/text/light-burst"],
  ["/docs/text/light-burst", "/docs/text/counter"],
  ["/docs/card/card-stack", "/docs/card/flip-card"],
  ["/docs/image/glass-bubble", "/docs/image/halftone-image"],
  ["/components", "/docs/card/card-stack"],
];

// Profiles match the two Lighthouse defaults: a mid-range phone on a slow 4G link, and desktop.
const PROFILES = {
  mobile: {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
    cpu: 4,
    net: {
      latency: 150,
      downloadThroughput: (1638.4 * 1024) / 8,
      uploadThroughput: (675 * 1024) / 8,
    },
  },
  desktop: {
    viewport: { width: 1440, height: 900 },
    isMobile: false,
    hasTouch: false,
    deviceScaleFactor: 1,
    cpu: 1,
    net: {
      latency: 40,
      downloadThroughput: (10240 * 1024) / 8,
      uploadThroughput: (10240 * 1024) / 8,
    },
  },
};

// ---------------------------------------------------------------------------------------------
// Static server: path, path.html, path/index.html; Brotli for text, cached per file.

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".mjs": "application/javascript",
  ".css": "text/css",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".ico": "image/x-icon",
};
const TEXT = new Set([".html", ".js", ".mjs", ".css", ".txt", ".json", ".svg"]);
const brCache = new Map();

function resolveFile(urlPath) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPath);
  } catch {
    return null;
  }
  const p = path.join(DIR, decoded);
  const inside = path.relative(DIR, p);
  if (inside.startsWith("..") || path.isAbsolute(inside)) return null;
  const tries = [p, `${p}.html`, path.join(p, "index.html")];
  return tries.find((t) => existsSync(t) && statSync(t).isFile()) ?? null;
}

function serve() {
  const server = http.createServer((req, res) => {
    const urlPath = req.url.split("?")[0];
    const file = resolveFile(urlPath);
    if (!file) {
      res.writeHead(404);
      res.end();
      return;
    }
    const ext = path.extname(file);
    const headers = { "content-type": TYPES[ext] ?? "application/octet-stream" };
    if (TEXT.has(ext) && /\bbr\b/.test(req.headers["accept-encoding"] ?? "")) {
      let body = brCache.get(file);
      if (!body) {
        body = brotliCompressSync(readFileSync(file), {
          params: { [constants.BROTLI_PARAM_QUALITY]: 4 },
        });
        brCache.set(file, body);
      }
      res.writeHead(200, { ...headers, "content-encoding": "br", "content-length": body.length });
      res.end(body);
      return;
    }
    res.writeHead(200, { ...headers, "content-length": statSync(file).size });
    createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(PORT, () => resolve(server)));
}

// ---------------------------------------------------------------------------------------------
// Browser helpers

const ORIGIN = `http://localhost:${PORT}`;

// Runs in the page before any of its scripts: collects paint, layout-shift and long-task entries.
function observeVitals() {
  window.__bench = { lcp: 0, cls: 0, longtasks: [], fcp: 0, events: [] };
  const b = window.__bench;
  const po = (type, fn, opts = {}) => {
    try {
      new PerformanceObserver((list) => list.getEntries().forEach(fn)).observe({
        type,
        buffered: true,
        ...opts,
      });
    } catch {}
  };
  po("largest-contentful-paint", (e) => {
    b.lcp = e.startTime;
  });
  po("paint", (e) => {
    if (e.name === "first-contentful-paint") b.fcp = e.startTime;
  });
  po("layout-shift", (e) => {
    if (!e.hadRecentInput) b.cls += e.value;
  });
  po("longtask", (e) => {
    b.longtasks.push({ start: e.startTime, duration: e.duration });
  });
  po("event", (e) => b.events.push({ name: e.name, duration: e.duration }), {
    durationThreshold: 16,
  });
}

async function newContext(browser, profile) {
  const p = PROFILES[profile];
  const context = await browser.newContext({
    viewport: p.viewport,
    isMobile: p.isMobile,
    hasTouch: p.hasTouch,
    deviceScaleFactor: p.deviceScaleFactor,
    colorScheme: "light",
  });
  try {
    return await setUpContext(context, p);
  } catch (error) {
    await context.close().catch(() => {});
    throw error;
  }
}

/** Closes the context however the measurement ends, so a failed run leaves nothing open. */
async function withContext(browser, profile, run) {
  const handle = await newContext(browser, profile);
  try {
    return await run(handle);
  } finally {
    await handle.context.close().catch(() => {});
  }
}

async function setUpContext(context, p) {
  await context.route(
    (url) => url.origin !== ORIGIN,
    (route) => route.abort(),
  );
  await context.addInitScript(observeVitals);
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: false });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, ...p.net });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });

  // Count bytes on the wire per request, split by type.
  const traffic = { requests: 0, bytes: 0, js: 0, html: 0, data: 0, css: 0 };
  const kinds = new Map();
  cdp.on("Network.responseReceived", (e) => {
    if (!e.response.url.startsWith(ORIGIN)) return;
    const u = new URL(e.response.url).pathname;
    const kind =
      e.type === "Script"
        ? "js"
        : e.type === "Document"
          ? "html"
          : e.type === "Stylesheet"
            ? "css"
            : /\.(txt|json)$/.test(u) || e.type === "Fetch" || e.type === "XHR"
              ? "data"
              : "other";
    kinds.set(e.requestId, kind);
  });
  cdp.on("Network.loadingFinished", (e) => {
    const kind = kinds.get(e.requestId);
    if (!kind) return;
    traffic.requests += 1;
    traffic.bytes += e.encodedDataLength;
    if (kind in traffic) traffic[kind] += e.encodedDataLength;
  });
  const resetTraffic = () => {
    for (const k of Object.keys(traffic)) traffic[k] = 0;
  };
  return { context, page, cdp, traffic, resetTraffic };
}

// Wait until the network has been quiet for `quiet` ms (no requests in flight).
async function settle(page, quiet = 1500, max = 20000) {
  await page.waitForLoadState("load", { timeout: 60000 }).catch(() => {});
  await page.waitForLoadState("networkidle", { timeout: max }).catch(() => {});
  await page.waitForTimeout(quiet);
}

const median = (xs) => {
  const v = xs.filter((x) => typeof x === "number" && Number.isFinite(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

/** Medians of the runs that finished, with how many did: a median of one run says so. */
function summarize(runs) {
  const ok = runs.filter(Boolean).length;
  if (!ok) return { ok: 0, failed: runs.length };
  const keys = Object.keys(runs.find(Boolean));
  const out = { ok, failed: runs.length - ok };
  for (const k of keys) {
    const vals = runs.map((r) => r?.[k]);
    const flags = vals.filter((v) => typeof v === "boolean");
    if (vals.every((v) => v === null || v === undefined)) out[k] = null;
    // A reload in any run is reported; kept-shell flags hold only if every run kept it.
    else if (flags.length) out[k] = k === "reloaded" ? flags.some(Boolean) : flags.every(Boolean);
    else out[k] = median(vals);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------
// First load

async function measureLoad(browser, profile, url) {
  return withContext(browser, profile, async ({ page, traffic }) => {
    const response = await page.goto(ORIGIN + url, { waitUntil: "commit", timeout: 90000 });
    if (!response?.ok()) throw new Error(`${url}: HTTP ${response?.status()}`);
    await settle(page, 2500);
    // Scrolling or input would end LCP; none happens here, so the last entry is the final LCP.
    const m = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      const b = window.__bench;
      const tbt = b.longtasks
        .filter((t) => t.start >= b.fcp)
        .reduce((s, t) => s + Math.max(0, t.duration - 50), 0);
      return {
        ttfb: nav.responseStart,
        fcp: b.fcp,
        lcp: b.lcp,
        cls: b.cls,
        tbt,
        domContentLoaded: nav.domContentLoadedEventEnd,
        load: nav.loadEventEnd,
      };
    });
    const result = {
      ...m,
      requests: traffic.requests,
      kb: traffic.bytes / 1024,
      jsKb: traffic.js / 1024,
      htmlKb: traffic.html / 1024,
      dataKb: traffic.data / 1024,
      cssKb: traffic.css / 1024,
    };
    return result;
  });
}

// ---------------------------------------------------------------------------------------------
// Navigation

async function measureNav(browser, profile, from, to, mode) {
  return withContext(browser, profile, async ({ page, traffic, resetTraffic }) => {
    const response = await page.goto(ORIGIN + from, { waitUntil: "commit", timeout: 90000 });
    if (!response?.ok()) throw new Error(`${from}: HTTP ${response?.status()}`);
    await settle(page, 2000);

    const fromTitle = await page.locator("h1").first().textContent();
    // Prefer the sidebar link, then any link to the target that is on screen, then any at all.
    const ok = await page.evaluate(
      ({ to, SIDEBAR, RAIL }) => {
        const all = [...document.querySelectorAll(`a[href="${to}"]`)];
        const link =
          document.querySelector(`${SIDEBAR} a[href="${to}"]`) ??
          all.find((a) => a.offsetParent) ??
          all[0];
        if (!link) return false;
        link.scrollIntoView({ block: "center" });
        window.__link = link;
        window.__shell = {
          sidebar: document.querySelector(SIDEBAR),
          rail: document.querySelector(RAIL),
        };
        window.__bench.longtasks = [];
        return true;
      },
      { to, SIDEBAR, RAIL },
    );
    if (!ok) {
      return null;
    }
    await page.waitForTimeout(300);
    resetTraffic();

    if (mode === "hover") {
      // Pointer events as a real hover sends them, so intent prefetch runs whatever the router.
      // A pointer typically rests on a link for 100 to 300 ms before the press.
      await page.evaluate(() => {
        const a = window.__link;
        for (const type of [
          "pointerover",
          "pointerenter",
          "mouseover",
          "mouseenter",
          "pointermove",
          "mousemove",
        ])
          a.dispatchEvent(
            new (type.startsWith("pointer") ? PointerEvent : MouseEvent)(type, {
              bubbles: !type.endsWith("enter"),
              cancelable: true,
              view: window,
            }),
          );
      });
      await page.waitForTimeout(200);
    }
    const t0 = await page.evaluate(() => {
      // Wall-clock based, so a move that ends in a new document is still timed correctly.
      const t = performance.timeOrigin + performance.now();
      window.__link.click();
      return t;
    });

    // Done when the URL, the title and the first preview or code block belong to the new page.
    await page.waitForFunction(
      ({ to, fromTitle }) => {
        if (location.pathname.replace(/\/$/, "") !== to) return false;
        const h1 = document.querySelector("h1");
        if (!h1 || h1.textContent === fromTitle) return false;
        return Boolean(
          document.querySelector(
            "main [data-stage], main .code-window-body, main pre, main iframe",
          ),
        );
      },
      { to, fromTitle },
      { timeout: 30000, polling: "raf" },
    );
    const done = await page.evaluate(() => performance.timeOrigin + performance.now());
    await settle(page, 1500, 10000);
    const after = await page.evaluate(
      ({ SIDEBAR, RAIL }) =>
        // A full reload (the in-place move failed and the page was loaded again) keeps nothing.
        !window.__shell
          ? { sidebarKept: false, railKept: false, reloaded: true }
          : {
              // null when the page had none to keep (phones show the menu only when opened).
              sidebarKept: window.__shell.sidebar
                ? window.__shell.sidebar === document.querySelector(SIDEBAR) &&
                  document.contains(window.__shell.sidebar)
                : null,
              railKept: window.__shell.rail
                ? window.__shell.rail === document.querySelector(RAIL) &&
                  document.contains(window.__shell.rail)
                : null,
              longtask: window.__bench.longtasks.reduce((s, t) => s + t.duration, 0),
              cls: window.__bench.cls,
            },
      { SIDEBAR, RAIL },
    );
    const result = {
      ms: done - t0,
      longtask: after.longtask,
      requests: traffic.requests,
      kb: traffic.bytes / 1024,
      sidebarKept: after.sidebarKept,
      railKept: after.railKept,
      reloaded: after.reloaded ?? false,
    };
    return result;
  });
}

// ---------------------------------------------------------------------------------------------
// Interaction: Guide -> Source tab

async function measureTab(browser, profile, url) {
  return withContext(browser, profile, async ({ page }) => {
    const response = await page.goto(ORIGIN + url, { waitUntil: "commit", timeout: 90000 });
    if (!response?.ok()) throw new Error(`${url}: HTTP ${response?.status()}`);
    await settle(page, 2000);
    await page.evaluate(() => {
      window.__bench.events = [];
    });
    const tab = page.getByRole("tab", { name: "Source" }).first();
    await tab.scrollIntoViewIfNeeded();
    await tab.click();
    await page.waitForTimeout(1500);
    const ms = await page.evaluate(() =>
      Math.max(
        0,
        ...window.__bench.events
          .filter((e) => /pointer|click|key/.test(e.name))
          .map((e) => e.duration),
      ),
    );
    return { ms };
  });
}

// ---------------------------------------------------------------------------------------------

async function main() {
  if (!existsSync(DIR)) throw new Error(`No build at ${DIR}`);
  const server = await serve();
  // CHROMIUM_PATH points at a browser when the installed Playwright has none of its own.
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  );
  const report = {
    label: LABEL,
    dir: DIR,
    runs: RUNS,
    date: new Date().toISOString(),
    load: {},
    nav: {},
    inp: {},
  };

  for (const profile of Object.keys(PROFILES)) {
    if (!ONLY || ONLY === "load") {
      report.load[profile] = {};
      for (const url of LOAD_PAGES) {
        const runs = [];
        for (let i = 0; i < RUNS; i++)
          runs.push(await measureLoad(browser, profile, url).catch(() => null));
        report.load[profile][url] = summarize(runs);
        console.log(profile, "load", url, JSON.stringify(report.load[profile][url]));
      }
    }
    if (!ONLY || ONLY === "nav") {
      report.nav[profile] = {};
      for (const [from, to] of NAV_PAIRS.filter(([start]) => !FROM || start === FROM)) {
        for (const mode of ["hover", "click"]) {
          const runs = [];
          for (let i = 0; i < RUNS; i++)
            runs.push(
              await measureNav(browser, profile, from, to, mode).catch((e) => {
                if (process.env.BENCH_DEBUG) console.error(String(e).slice(0, 400));
                return null;
              }),
            );
          const key = `${from} -> ${to} (${mode})`;
          report.nav[profile][key] = summarize(runs);
          console.log(profile, "nav", key, JSON.stringify(report.nav[profile][key]));
        }
      }
    }
    if (!ONLY || ONLY === "inp") {
      report.inp[profile] = {};
      for (const url of ["/docs/text/counter", "/docs/image/glass-bubble"]) {
        const runs = [];
        for (let i = 0; i < RUNS; i++)
          runs.push(await measureTab(browser, profile, url).catch(() => null));
        report.inp[profile][url] = summarize(runs);
        console.log(profile, "inp", url, JSON.stringify(report.inp[profile][url]));
      }
    }
  }

  await browser.close();
  server.close();
  mkdirSync(".bench", { recursive: true });
  const file = path.join(".bench", `${LABEL}.json`);
  writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`Wrote ${file}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
