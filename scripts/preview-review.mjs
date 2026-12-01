// A local page for reviewing recorded gallery previews before they are uploaded. It shows every
// take in ./.preview-out (from `pnpm previews:build`) in light and dark, and saves a verdict and
// notes per story to ./.preview-review/notes.json as you go.
//
//   pnpm previews:review [--port=4789]   # then open the printed URL
//
// notes.json maps a story id to:
//   status    "ok" (looks good), "fix" (needs work) or "" (not reviewed)
//   hash      the take the verdict was given on; a newer take resets "fix" and flags "ok"
//   issues    any of broken, interaction, cutoff, entrance, other
//   record    any of click, hover, scroll, drag, type, wait
//   fix, how  free text: what to change in the component, and how to film it
//   previous  the last verdict and notes, kept when a newer take replaces the one reviewed
// A story is approved for upload only when its status is "ok" and its hash matches the take.

import {
  createReadStream,
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const OUT_DIR = join(ROOT, ".preview-out");
const RUN = join(OUT_DIR, "run.json");
const NOTES_DIR = join(ROOT, ".preview-review");
const NOTES = join(NOTES_DIR, "notes.json");
const PORT = Number(
  process.argv.find((a) => a.startsWith("--port="))?.slice(7) || process.env.PORT || 4789,
);
const TYPES = { ".mp4": "video/mp4", ".webp": "image/webp" };

const readJSON = (file, fallback) =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;

function blankNote() {
  return { status: "", hash: "", issues: [], record: [], fix: "", how: "" };
}

/** Every story in the last run, with the files of its current take. */
function takes() {
  const run = readJSON(RUN, { items: {} });
  return Object.entries(run.items)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([story, entry]) => {
      const item = { story, hash: entry.hash, video: entry.video };
      for (const f of entry.files) {
        const size = (file) => Math.round(statSync(join(OUT_DIR, file)).size / 1024);
        item[f.theme] = {
          poster: `/media/${f.poster}`,
          video: entry.video ? `/media/${f.video}` : null,
          kb: size(entry.video ? f.video : f.poster),
        };
      }
      return item;
    });
}

/**
 * Notes against the current takes. A "fix" given on an older take moves to `previous` and the
 * story goes back to not reviewed; an "ok" on an older take stays, but is not approved until it is
 * confirmed on the new one.
 */
function currentNotes() {
  const notes = readJSON(NOTES, {});
  let changed = false;
  for (const { story, hash } of takes()) {
    const note = notes[story];
    if (!note?.hash || note.hash === hash || note.status !== "fix") continue;
    const { previous: _, ...last } = note;
    notes[story] = { ...blankNote(), previous: last };
    changed = true;
  }
  if (changed) save(notes);
  return notes;
}

function save(notes) {
  mkdirSync(NOTES_DIR, { recursive: true });
  writeFileSync(NOTES, `${JSON.stringify(notes, null, 2)}\n`);
}

function sendFile(req, res, file) {
  const size = statSync(file).size;
  const type = TYPES[extname(file)] ?? "application/octet-stream";
  const range = req.headers.range?.match(/bytes=(\d*)-(\d*)/);
  if (range) {
    const start = Number(range[1] || 0);
    const end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, {
      "content-type": type,
      "content-range": `bytes ${start}-${end}/${size}`,
      "accept-ranges": "bytes",
      "content-length": end - start + 1,
    });
    createReadStream(file, { start, end }).pipe(res);
    return;
  }
  res.writeHead(200, { "content-type": type, "content-length": size, "accept-ranges": "bytes" });
  createReadStream(file).pipe(res);
}

const json = (res, body) => {
  res.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
  res.end(JSON.stringify(body));
};

const server = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname === "/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
    res.end(PAGE);
    return;
  }
  if (url.pathname === "/api/takes") return json(res, takes());
  if (url.pathname === "/api/notes" && req.method === "GET") return json(res, currentNotes());
  if (url.pathname === "/api/notes" && req.method === "PATCH") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      try {
        // Merge per story into what is on disk; null clears a story's note.
        const notes = readJSON(NOTES, {});
        for (const [story, note] of Object.entries(JSON.parse(body))) {
          if (note) notes[story] = note;
          else delete notes[story];
        }
        save(notes);
        res.writeHead(204).end();
      } catch {
        res.writeHead(400).end();
      }
    });
    return;
  }
  if (url.pathname.startsWith("/media/")) {
    const rel = normalize(decodeURIComponent(url.pathname.slice("/media/".length)));
    const file = join(OUT_DIR, rel);
    if (!rel.startsWith("previews/") || !existsSync(file)) return res.writeHead(404).end();
    return sendFile(req, res, file);
  }
  res.writeHead(404).end();
});

if (!existsSync(RUN)) {
  console.error("No .preview-out/run.json. Run `pnpm previews:build` first.");
  process.exit(1);
}
server.listen(PORT, "127.0.0.1", () => console.log(`Review: http://127.0.0.1:${PORT}`));

const PAGE = `<!doctype html>
<meta charset="utf-8">
<title>Preview review</title>
<style>
:root{color-scheme:light dark;font:14px/1.45 system-ui,sans-serif;--line:color-mix(in srgb,CanvasText 14%,transparent);--soft:color-mix(in srgb,CanvasText 6%,transparent)}
*{box-sizing:border-box}
body{margin:0;background:Canvas;color:CanvasText}
.bar{position:sticky;top:0;z-index:2;display:flex;gap:12px;align-items:center;flex-wrap:wrap;padding:12px 16px;background:Canvas;border-bottom:1px solid var(--line)}
.bar h1{font-size:16px;margin:0 8px 0 0}
.filters{display:flex;gap:4px;flex-wrap:wrap}
.filters button{font:inherit;font-size:13px;border:1px solid var(--line);background:transparent;color:inherit;border-radius:999px;padding:4px 10px;cursor:pointer}
.filters button[aria-pressed=true]{background:CanvasText;color:Canvas}
input[type=search]{font:inherit;padding:5px 10px;border:1px solid var(--line);border-radius:8px;background:transparent;color:inherit;width:220px}
.count{font-size:12px;opacity:.6;margin-left:auto}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(620px,1fr));gap:16px;padding:16px;align-items:start}
article{border:1px solid var(--line);border-radius:12px;padding:12px;display:grid;gap:10px;align-content:start}
article[data-status=ok]{border-color:#30a46c}
article[data-status=fix]{border-color:#e5484d}
header{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
header b{font:600 13px ui-monospace,monospace}
.tag{font-size:11px;border-radius:6px;padding:1px 6px;background:var(--soft)}
.tag.warn{background:#ffcc00;color:#111}
.pair{display:grid;grid-template-columns:1fr 1fr;gap:8px}
figure{margin:0}
.media,.none{display:block;width:100%;aspect-ratio:5/4;border-radius:10px;background:#888;object-fit:cover}
.none{display:grid;place-items:center;background:var(--soft);font-size:13px;opacity:.7}
figcaption{font-size:12px;opacity:.65;margin-top:3px}
.prev{font-size:12px;border-left:3px solid #ffcc00;padding:4px 8px;background:var(--soft);border-radius:0 6px 6px 0}
.status{display:flex;gap:6px}
.status label{border:1px solid var(--line);border-radius:999px;padding:3px 10px;cursor:pointer;font-size:13px}
.status input{display:none}
.status label:has(input[value=ok]:checked){background:#30a46c;color:#fff;border-color:#30a46c}
.status label:has(input[value=fix]:checked){background:#e5484d;color:#fff;border-color:#e5484d}
.details{display:none;gap:8px}
article[data-status=fix] .details{display:grid}
.chips{display:flex;gap:6px;flex-wrap:wrap}
.chips label{font-size:12px;border:1px solid var(--line);border-radius:6px;padding:2px 8px;cursor:pointer}
.chips label:has(input:checked){background:CanvasText;color:Canvas}
.chips input{display:none}
.chips .k{font-size:12px;opacity:.6;align-self:center;min-width:92px}
textarea{font:inherit;font-size:13px;width:100%;min-height:52px;padding:6px 8px;border:1px solid var(--line);border-radius:8px;background:transparent;color:inherit;resize:vertical}
</style>
<div class="bar">
  <h1>Preview review</h1>
  <div class="filters" id="filters"></div>
  <input type="search" id="q" placeholder="Filter by name">
  <span class="count" id="count">loading…</span>
</div>
<div class="grid" id="grid"></div>
<template id="card">
  <article>
    <header><b class="name"></b><span class="tags"></span></header>
    <div class="pair"></div>
    <div class="prev" hidden></div>
    <div class="status">
      <label><input type="radio" value="ok"> Looks good</label>
      <label><input type="radio" value="fix"> Needs work</label>
      <label><input type="radio" value=""> Not reviewed</label>
    </div>
    <div class="details">
      <div class="chips" data-key="issues"><span class="k">What's wrong</span></div>
      <div class="chips" data-key="record"><span class="k">How to record</span></div>
      <textarea data-key="fix" placeholder="What to fix in the component"></textarea>
      <textarea data-key="how" placeholder="How to record it (e.g. click the second tab, then scroll down)"></textarea>
    </div>
  </article>
</template>
<script>
const ISSUES = { broken: "Component broken", interaction: "Interaction missing", cutoff: "Cut off / framing", entrance: "Entrance missing", other: "Other" };
const RECORD = { click: "Click", hover: "Hover", scroll: "Scroll", drag: "Drag", type: "Type text", wait: "Play longer" };
const FILTERS = { todo: "Not reviewed", refreshed: "Refreshed", fix: "Needs work", ok: "Looks good", all: "All" };
let takes = [], notes = {}, filter = "todo", timer;

const blank = () => ({ status: "", hash: "", issues: [], record: [], fix: "", how: "" });
const note = (story) => (notes[story] ??= blank());
// Reviewed on an older take and not yet confirmed on this one.
const refreshed = (t) => notes[t.story]?.status === "ok" && notes[t.story].hash !== t.hash;
const isNew = (t) => !notes[t.story]?.status && notes[t.story]?.previous;

function counts() {
  const s = takes.map((t) => (refreshed(t) ? "refreshed" : notes[t.story]?.status || ""));
  const n = (v) => s.filter((x) => x === v).length;
  return n("ok") + " good · " + n("refreshed") + " refreshed · " + n("fix") + " need work · " + n("") + " not reviewed";
}
// Only the stories edited here are sent, so two open tabs never overwrite each other's notes.
const dirty = new Set();
let sending = Promise.resolve();
function save(story) {
  dirty.add(story);
  const el = document.getElementById("count");
  el.textContent = "saving…";
  clearTimeout(timer);
  // One save at a time, so an older note can never land after a newer one.
  timer = setTimeout(() => (sending = sending.then(flush)), 400);
}
async function flush() {
  if (!dirty.size) return;
  const el = document.getElementById("count");
  const used = (n) => n.status || n.previous || n.fix || n.how || n.issues.length || n.record.length;
  const sent = [...dirty];
  const changes = Object.fromEntries(sent.map((s) => [s, used(notes[s]) ? notes[s] : null]));
  dirty.clear();
  // A failed save keeps those stories queued, so the next save sends them again.
  const ok = await fetch("/api/notes", { method: "PATCH", body: JSON.stringify(changes) })
    .then((r) => r.ok, () => false);
  if (!ok) for (const s of sent) dirty.add(s);
  el.textContent = ok ? "saved · " + counts() : "save failed";
}
function tile(t, theme) {
  if (!t) return '<figure><div class="none">' + theme + ": not filmed</div></figure>";
  const media = t.video
    ? '<video class="media" data-src="' + t.video + '" poster="' + t.poster + '" muted loop playsinline preload="none"></video>'
    : '<img class="media" src="' + t.poster + '" alt="">';
  return "<figure>" + media + "<figcaption>" + theme + " · " + t.kb + " KB" + (t.video ? "" : " · still") + "</figcaption></figure>";
}
const io = new IntersectionObserver((entries) => {
  for (const { target: v, isIntersecting } of entries) {
    if (isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); }
    else v.pause();
  }
}, { rootMargin: "200px" });

function render() {
  const q = document.getElementById("q").value.trim().toLowerCase();
  const grid = document.getElementById("grid");
  grid.replaceChildren();
  for (const t of takes) {
    const n = note(t.story);
    if (q && !t.story.includes(q)) continue;
    if (filter === "todo" && n.status) continue;
    if (filter === "refreshed" && !refreshed(t)) continue;
    if (filter === "fix" && n.status !== "fix") continue;
    if (filter === "ok" && (n.status !== "ok" || refreshed(t))) continue;
    const card = document.getElementById("card").content.firstElementChild.cloneNode(true);
    card.dataset.status = n.status;
    card.querySelector(".name").textContent = t.story;
    const tags = [];
    if (isNew(t)) tags.push('<span class="tag">new take</span>');
    if (refreshed(t)) tags.push('<span class="tag warn">refreshed take · confirm</span>');
    if (Math.max(t.light?.kb ?? 0, t.dark?.kb ?? 0) > 150) tags.push('<span class="tag warn">large file</span>');
    card.querySelector(".tags").innerHTML = tags.join(" ");
    card.querySelector(".pair").innerHTML = tile(t.light, "light") + tile(t.dark, "dark");
    if (n.previous) {
      const p = n.previous;
      const parts = [
        p.status === "ok" ? "Looks good" : p.status === "fix" ? "Needs work" : "",
        [...(p.issues || []).map((k) => ISSUES[k]), ...(p.record || []).map((k) => RECORD[k])].filter(Boolean).join(", "),
        p.fix && "Fix: " + p.fix,
        p.how && "Record: " + p.how,
      ].filter(Boolean);
      const el = card.querySelector(".prev");
      el.hidden = false;
      el.textContent = "Previous note · " + (parts.join(" · ") || "no details");
    }
    const stamp = () => { n.hash = t.hash; };
    for (const r of card.querySelectorAll(".status input")) {
      r.name = "s-" + t.story;
      r.checked = r.value === n.status;
      r.onchange = () => { n.status = r.value; stamp(); card.dataset.status = r.value; save(t.story); };
    }
    // Clicking Looks good again confirms a refreshed take.
    card.querySelector(".status input[value=ok]").parentElement.onclick = () => {
      if (refreshed(t)) { stamp(); card.querySelector(".tag.warn")?.remove(); save(t.story); }
    };
    for (const [key, options] of [["issues", ISSUES], ["record", RECORD]]) {
      const box = card.querySelector("[data-key=" + key + "]");
      for (const [value, label] of Object.entries(options)) {
        const l = document.createElement("label");
        l.innerHTML = '<input type="checkbox"> ' + label;
        const c = l.firstChild;
        c.checked = n[key].includes(value);
        c.onchange = () => { n[key] = c.checked ? [...n[key], value] : n[key].filter((x) => x !== value); save(t.story); };
        box.append(l);
      }
    }
    for (const area of card.querySelectorAll("textarea")) {
      area.value = n[area.dataset.key];
      area.oninput = () => {
        n[area.dataset.key] = area.value;
        if (!n.status) { n.status = "fix"; stamp(); card.dataset.status = "fix"; card.querySelector("input[value=fix]").checked = true; }
        save(t.story);
      };
    }
    grid.append(card);
    for (const v of card.querySelectorAll("video")) io.observe(v);
  }
}
function renderFilters() {
  document.getElementById("filters").replaceChildren(...Object.entries(FILTERS).map(([k, label]) => {
    const b = document.createElement("button");
    b.textContent = label;
    b.setAttribute("aria-pressed", k === filter);
    b.onclick = () => { filter = k; renderFilters(); render(); };
    return b;
  }));
}
document.getElementById("q").oninput = render;
(async () => {
  [takes, notes] = await Promise.all([fetch("/api/takes").then((r) => r.json()), fetch("/api/notes").then((r) => r.json())]);
  for (const n of Object.values(notes)) Object.assign(n, { ...blank(), ...n });
  document.getElementById("count").textContent = counts();
  renderFilters();
  render();
})();
</script>
`;
