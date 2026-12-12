// The 1200x630 share card (og:image). One frame for every page:
//   left:  the lockup, the page's name, and a thread that loops into one short line at a time and
//          ends in a flourish;
//   right: a tray (label strip) holding a panel. Component pages show the
//          component's gallery still; pages without one show a State picture (state-picture.mjs).
// Type is Urbanist only (self-hosted under public/og-fonts/, see scripts/sync-og-fonts.mjs), with
// hierarchy from weight and size. Colours are the site's neutrals.
//
// Bump TEMPLATE_VERSION when the design changes: it is part of the cache hash.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { statePictureScript } from "./state-picture.mjs";

export const TEMPLATE_VERSION = "27";

const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c],
  );

// The animata mark cropped to its ink (components/icons.tsx logoMark), drawn in the text colour.
const MARK = `<svg class="mark" viewBox="13.4 19.2 103.6 92.8" aria-hidden="true"><g fill="currentColor" transform="translate(.617 -5.527)"><rect width="15.875" height="89.958" x="-77.96" y="51.678" ry="10.238" rx="7.938" transform="scale(-1 1) rotate(17.213)"/><rect width="15.875" height="89.958" x="72.392" y="-50.599" ry="7.938" rx="7.938" transform="rotate(51.226)"/><path d="M102.613 69.028a49.995 49.995 0 0 1-23.928 4.418c-25.89-1.601-35.3-20.516-41.124-20.877a7.937 7.937 0 0 0-8.412 7.433c-.077 1.888.457 3.884 1.635 5.388 11.252 13.619 27.898 22.724 46.921 23.9 11.198.693 20.369-.764 29.911-5.114l7.41-12.2z"/></g></svg>`;

const THEMES = {
  light: {
    bg: "#fdfcfb",
    tray: "#ebe9e4",
    ink: "#333333",
    soft: "#6e6e6e",
    thread: "#c4c1ba",
    stage: "#fdfdfc",
  },
  dark: {
    bg: "#0b0b0a",
    tray: "#1a1917",
    ink: "#f2f1ee",
    soft: "#a09fa6",
    thread: "#4a4743",
    stage: "#000000",
  },
};

// Urbanist, inlined from public/og-fonts/ so a render never depends on a font request.
const FONT_DIR = fileURLToPath(new URL("../../public/og-fonts/", import.meta.url));
let fontsCss;
export function ogFontsCss() {
  fontsCss ??= `<style>${[400, 500, 600, 700]
    .map((w) => {
      const data = readFileSync(join(FONT_DIR, `urbanist-latin-${w}-normal.woff2`)).toString(
        "base64",
      );
      return `@font-face{font-family:"Urbanist";font-style:normal;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2");}`;
    })
    .join("")}</style>`;
  return fontsCss;
}

// The thread: a pen tip under the lockup, a loop beside each of the three lines (centred at
// y 324, 378, 432), then the flourish and its end dot.
const loop = (y) =>
  `V${y - 14} C78 ${y + 8} 104 ${y + 12} 104 ${y} C104 ${y - 12} 80 ${y - 10} 78 ${y + 14}`;
const THREAD = `M78 112 ${loop(324)} ${loop(378)} ${loop(432)} V530 C78 546 86 552 98 552 H150 C162 552 164 534 174 534 C184 534 186 570 198 570 C210 570 212 552 224 552 H282`;

const css = (t) => `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: 1200px; height: 630px; overflow: hidden; }
  body { position: relative; background: ${t.bg}; color: ${t.ink};
    font-family: "Urbanist", sans-serif; -webkit-font-smoothing: antialiased; }
  .thread { position: absolute; inset: 0; }
  .brand { position: absolute; left: 64px; top: 52px; display: flex; align-items: baseline; gap: 0.1em;
    font-size: 30px; font-weight: 600; letter-spacing: -0.03em; line-height: 1; }
  .mark { height: 0.69em; width: auto; position: relative; top: 0.06em; }
  h1 { position: absolute; left: 112px; top: 134px; width: 460px; font-weight: 700;
    letter-spacing: -0.04em; line-height: 0.95; white-space: pre-line; }
  .lines { position: absolute; left: 122px; top: 310px; display: flex; flex-direction: column; gap: 26px;
    font-size: 20px; font-weight: 500; line-height: 28px; color: ${t.soft}; white-space: nowrap; }
  .lines b { color: ${t.ink}; font-weight: 600; }
  .tray { position: absolute; border-radius: 22px; padding: 0 4px 4px; display: flex;
    flex-direction: column; background-color: ${t.tray}; }
  .strip { height: 50px; flex-shrink: 0; display: flex; align-items: center; justify-content: space-between;
    padding: 0 14px; font-size: 18px; }
  .strip b { font-weight: 600; } .strip span { font-weight: 500; color: ${t.soft}; }
  .panel { border-radius: 18px; overflow: hidden; display: flex; align-items: center;
    justify-content: center; background: ${t.stage}; }
  .panel canvas { display: block; width: 100%; height: 100%; }
  .panel img { display: block; }
`;

// Shrink the name until it fits in two lines and the small lines until they clear the tray, then
// mark the card ready once its picture has loaded or been drawn.
const fitText = (start) => `
  const h1 = document.querySelector('h1');
  for (let size = ${start}; size > 40; size -= 2) {
    h1.style.fontSize = size + 'px';
    if (h1.offsetHeight <= size * 0.95 * 2 + 2 && h1.scrollWidth <= h1.clientWidth) break;
  }
  const lines = document.querySelector('.lines');
  for (let size = 20; size > 14; size -= 1) {
    lines.style.fontSize = size + 'px';
    if (lines.scrollWidth <= 440) break;
  }
`;

// The area the tray sits in, and the largest panel inside it (the tray adds a 50px label strip
// and a 4px rim). A component panel hugs its component with the same margin on every side.
const AREA = { right: 1144, mid: 315, w: 544, h: 487 };
const PANEL_MAX = { w: AREA.w - 8, h: AREA.h - 54 };
const MARGIN = 28;
const MIN_PANEL_W = 300;

/** Panel and image sizes for a trimmed component image of w x h (CSS px). */
function fitPanel(w, h) {
  const s = Math.min((PANEL_MAX.w - 2 * MARGIN) / w, (PANEL_MAX.h - 2 * MARGIN) / h, 1.5);
  const iw = Math.round(w * s);
  const ih = Math.round(h * s);
  // A narrow component widens its margin to keep the label strip readable, on every side.
  const m = Math.max(MARGIN, (MIN_PANEL_W - iw) / 2);
  return { iw, ih, pw: Math.round(iw + 2 * m), ph: Math.min(Math.round(ih + 2 * m), PANEL_MAX.h) };
}

// The tray's finish: "plain" is a flat tray; "thread" has no fill, and the thread's line draws
// its outline.
function trayStyle(texture, t) {
  return texture === "thread"
    ? `background: transparent; box-shadow: inset 0 0 0 1.6px ${t.thread};`
    : "";
}

/**
 * One share card.
 *   title    the page's name (use "\n" to break it yourself)
 *   lines    up to three { pre, strong, post } lines; strong is set in the ink colour
 *   strip    [left, right] labels on the tray
 *   image    { src, width, height, bg, fill } of the component, trimmed to its content (fill:
 *            it paints the whole tile, so it fills the panel), or
 *   picture  a State picture name (pages without a component)
 *   texture  plain | thread
 */
export function cardTemplate({
  title,
  size = 76,
  lines = [],
  strip = ["", ""],
  image,
  picture,
  seed = 5,
  theme = "light",
  texture = "plain",
}) {
  const t = THEMES[theme] || THEMES.light;
  const line = (l) => `<div>${esc(l.pre)}<b>${esc(l.strong)}</b>${esc(l.post)}</div>`;
  const fit =
    image && !image.fill
      ? fitPanel(image.width, image.height)
      : { pw: PANEL_MAX.w, ph: PANEL_MAX.h };
  const tw = fit.pw + 8;
  const th = fit.ph + 54;
  const trayPos = `left: ${AREA.right - tw}px; top: ${Math.round(AREA.mid - th / 2)}px; width: ${tw}px; height: ${th}px; ${trayStyle(texture, t)}`;
  const panelStyle = `width: ${fit.pw}px; height: ${fit.ph}px;${image ? ` background: ${esc(image.bg)};` : ""}`;
  const panel = image
    ? image.fill
      ? `<img src="${esc(image.src)}" alt="" style="width: 100%; height: 100%; object-fit: cover">`
      : `<img src="${esc(image.src)}" alt="" style="width: ${fit.iw}px; height: ${fit.ih}px">`
    : `<canvas id="sp" width="1608" height="1299"></canvas>`;
  const ready = image
    ? `const img = document.querySelector('.panel img');
       const done = () => { window.__ogReady = true; };
       img.complete ? done() : (img.onload = done, img.onerror = done);`
    : statePictureScript({ picture, theme, seed });
  return `<!doctype html><html><head><meta charset="utf-8"/>${ogFontsCss()}<style>${css(t)}</style></head><body>
  <svg class="thread" width="1200" height="630" viewBox="0 0 1200 630" aria-hidden="true">
    <path d="M78 104 C77 108 77 112 78 118" fill="none" stroke="${t.thread}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="${THREAD}" fill="none" stroke="${t.thread}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="288" cy="552" r="3" fill="${t.thread}"/>
  </svg>
  <div class="brand">${MARK}<span>animata</span></div>
  <h1>${esc(title)}</h1>
  <div class="lines">${lines.slice(0, 3).map(line).join("")}</div>
  <div class="tray" style="${trayPos}"><div class="strip"><b>${esc(strip[0])}</b><span>${esc(strip[1])}</span></div>
    <div class="panel" style="${panelStyle}">${panel}</div></div>
  <script>document.fonts.ready.then(() => { ${fitText(Number(size) || 76)} ${ready} });</script>
</body></html>`;
}
