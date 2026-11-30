import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("animata");

/** Values that scale with their container rather than sitting on a fixed step. */
const PROPORTIONAL = /\[[^\]]*(?:cqi|cqw|cqh|em|%|clamp)[^\]]*\]$/;

/**
 * The shared basics every component draws from. Values come from the shadcn theme, so a
 * component picks up the radius, colors and shadows of the app it is installed into.
 */
/** White marks sit on photos and saturated fills, where theme tokens would lose contrast. */
const FOREGROUND_ON_COLOR = /^(?:text|fill|stroke|border|ring)-white(?:\/\d+)?$/;

/** Translucent white or black layers are scrims, shines and hover washes, not surfaces. */
const SCRIM = /^(?:bg|from|via|to)-(?:white|black)\/\d+$/;

/** Widget and chart tiles: 32px squircle outside, 16px squircle on inset blocks. */
const SQUIRCLE = "[corner-shape:squircle]";

/** The soft surface shadow for tiles, light and dark. */
const SURFACE_SHADOWS = new Set([
  "shadow-[0_0_0_1px_rgb(0_0_0/0.04),0_1px_1px_rgb(0_0_0/0.03),0_4px_8px_-2px_rgb(0_0_0/0.05),0_16px_32px_-12px_rgb(0_0_0/0.12)]",
  "shadow-[0_0_0_1px_rgb(255_255_255/0.08),inset_0_1px_0_rgb(255_255_255/0.08),0_16px_32px_-12px_rgb(0_0_0/0.6)]",
  "shadow-[0_0_0_1px_rgb(255_255_255/0.06),inset_0_1px_0_rgb(255_255_255/0.06),0_16px_32px_-12px_rgb(0_0_0/0.35)]",
]);

const RULES = [
  {
    id: "radius",
    pattern: /\brounded(?:-[trblse]{1,2})?(?:-(2xl|3xl|4xl|\[[^\]]+\]))?(?=[\s"'`]|$)/g,
    allow: (match, source) =>
      /-(none|xs|sm|md|lg|xl|full)$/.test(match) ||
      PROPORTIONAL.test(match) ||
      (/-(2xl|4xl)$/.test(match) && source.includes(SQUIRCLE)),
    hint: "Use rounded-md (controls), rounded-lg (inner surfaces), rounded-xl (surfaces), rounded-full (pills).",
  },
  {
    id: "neutral",
    pattern:
      /\b(?:bg|text|border|ring|fill|stroke|from|via|to|divide|outline)-(?:(?:gray|zinc|slate|neutral|stone)-\d{2,3}|white|black)(?:\/\d+)?\b/g,
    allow: (match) => FOREGROUND_ON_COLOR.test(match) || SCRIM.test(match),
    hint: "Use bg-card, bg-muted, bg-background, text-foreground, text-muted-foreground, border-border.",
    skipColor: true,
  },
  {
    id: "hex",
    pattern: /\b(?:bg|text|border|ring|fill|stroke|from|via|to|shadow)-\[#[0-9a-fA-F]{3,8}\]/g,
    hint: "Use a theme token, or a Tailwind hue with a dark: variant.",
    skipColor: true,
  },
  {
    id: "shadow",
    pattern: /\bshadow-(?:md|xl|2xl|\[[^\]]+\])/g,
    allow: (match) => match.startsWith("shadow-[inset") || SURFACE_SHADOWS.has(match),
    hint: "Use shadow-sm at rest and shadow-lg for floating layers.",
  },
  {
    id: "spacing",
    pattern:
      /\b(?:p|px|py|pt|pb|pl|pr|gap|gap-x|gap-y)-(?:5|7|9|10|11|12|14|16|\[[^\]]+\])(?=[\s"'`]|$)/g,
    allow: (match) => PROPORTIONAL.test(match),
    hint: "Use the 1, 1.5, 2, 3, 4, 6, 8 steps.",
    skipIn: new Set(["hero", "features", "pricing", "faq", "scroll"]),
  },
  {
    id: "weight",
    pattern: /\bfont-(?:black|extrabold|bold|light|thin)\b/g,
    hint: "Use font-medium for labels and font-semibold for headings and numbers.",
    skipIn: new Set(["text"]),
  },
];

/** Where color is the effect itself, color rules do not apply. */
const COLOR_IS_THE_SUBJECT = new Set(["background", "text", "loading"]);

/** Skeleton placeholders are flat grey blocks by design, so the basics do not apply. */
const LOADING_SKELETONS = new Set(
  ["code", "cookie-banner", "list", "receipt", "report", "wide-card"].map(
    (name) => `loading/${name}.tsx`,
  ),
);

/** Components that recreate a known look on purpose. Reason shown in the report. */
const EXEMPT = {
  "features/product-features.tsx": "ceramic shop hero with its own type",
  "bento-grid/eight.tsx": "colorful bento tiles by design",
  "bento-grid/gradient.tsx": "dark stage that shows off the gradients",
  "graphs/bar-chart.tsx": "keeps its original bar spacing",
  "graphs/ring-chart.tsx": "dark activity-ring tile by design",
  "button/algolia-blue-button.tsx": "recreates a brand button",
  "button/algolia-white-button.tsx": "recreates a brand button",
  "button/duolingo.tsx": "recreates a brand button",
  "card/collab-card.tsx": "dark editor canvas with collaborator colors",
  "card/github-card-shiny.tsx": "recreates a brand card",
  "card/github-card-skew.tsx": "recreates a brand card",
  "card/led-board.tsx": "physical LED panel",
  "motion/announcement-ribbon.tsx": "brand yellow ribbon",
  "hero/slack-intro.tsx": "recreates a brand intro",
  "widget/battery-level.tsx": "dark tile by design",
  "widget/cycling.tsx": "dark tile by design",
  "widget/delivery-card.tsx": "dark tile by design",
  "widget/direction-card.tsx": "dark tile by design",
  "widget/flight-widget.tsx": "printed boarding pass",
  "widget/live-score.tsx": "physical scoreboard",
  "widget/mobile-detail.tsx": "dark tile by design",
  "widget/music-stack-interaction.tsx": "dark phone screen",
  "widget/notes.tsx": "sticky note paper",
  "widget/security-alert.tsx": "dark tile by design",
  "widget/storage-widget.tsx": "dark tile by design",
  "widget/study-timer.tsx": "dark tile by design",
  "widget/video-chat.tsx": "dark tile by design",
};

/**
 * `variant="rounded"` or `{ rounded: ... }` names an option; it is not a class list. A lone
 * quoted string still counts as classes when it is a `className` value or a conditional's
 * result, such as `active && "bg-slate-600"` or `open ? "bg-muted" : "bg-card"`.
 */
function isLoneStringValue(source, start, length) {
  const before = source[start - 1];
  const after = source[start + length];
  const next = source.slice(start + length).trimStart()[0];
  if (/[:?=]/.test(next ?? "")) return true;
  if (!(/["']/.test(before) && before === after)) return false;
  const lead = source.slice(0, start - 1).trimEnd();
  if (/\b(className|class)\s*=\s*\{?$/.test(lead)) return false;
  if (CLASS_HELPERS.has(enclosingCall(lead))) return false;
  if (/(&&|\|\||\?)$/.test(lead)) return false;
  if (isTernaryElse(lead)) return false;
  return true;
}

/**
 * Whether the text ends with the `:` of a ternary, so the string after it is the else branch.
 * Walks back over nested brackets to a `?` at the same depth; a `;`, a `,` or an unclosed
 * bracket first means the `:` belongs to an object entry, such as `{ "label": "font-bold" }`.
 */
function isTernaryElse(lead) {
  if (!lead.endsWith(":")) return false;
  const closers = { ")": "(", "]": "[", "}": "{" };
  let depth = 0;
  for (let i = lead.length - 2; i >= 0; i--) {
    const char = lead[i];
    if (char in closers) depth++;
    else if ("([{".includes(char)) {
      if (depth === 0) return false;
      depth--;
    } else if (depth === 0 && char === "?") return true;
    else if (depth === 0 && (char === ";" || char === ",")) return false;
  }
  return false;
}

const CLASS_HELPERS = new Set(["cn", "clsx", "classNames", "twMerge"]);

/** The name of the call whose argument list the text ends inside, such as `cn` for `cn("a", `. */
function enclosingCall(lead) {
  let depth = 0;
  for (let i = lead.length - 1; i >= 0; i--) {
    const char = lead[i];
    if (char === ")") depth++;
    else if (char === "(") {
      if (depth === 0) return lead.slice(0, i).match(/([\w$]+)\s*$/)?.[1];
      depth--;
    } else if (depth === 0 && /[;{}]/.test(char)) return undefined;
  }
  return undefined;
}

/** Single values kept on purpose, listed by file so a clean run means zero files. */
const KNOWN = {
  "card/case-study-card.tsx": ["pb-16", "pr-9"],
  "card/comment-reply-card.tsx": ["bg-[#e84b9d]"],
  "card/glowing-card.tsx": ["rounded-[30px]"],
  "features/content-scan.tsx": ["bg-[#887FF2]"],
  "graphs/commit-graph.tsx": ["rounded-[2px]"],
  "hero/hero-section.tsx": [
    "bg-slate-500",
    "bg-slate-700",
    "bg-slate-800",
    "bg-slate-900",
    "text-gray-800",
  ],
  "list/avatar-list.tsx": ["py-12"],
  "list/menu-animation.tsx": ["px-10"],
  "list/orbiting-items-3-d.tsx": ["from-slate-950", "to-slate-900"],
  "overlay/modal.tsx": ["bg-white"],
  "scroll/aperture-reveal.tsx": ["text-[#f4f2ed]"],
  "widget/calendar-widget.tsx": [
    "text-slate-900",
    "bg-[#fefefe]",
    "bg-gray-100",
    "bg-slate-200",
    "border-slate-200",
    "text-black",
    "text-gray-500",
  ],
  "widget/calorie-counter.tsx": [
    "bg-gray-100",
    "bg-gray-400/10",
    "bg-slate-800",
    "border-gray-200",
    "text-gray-200",
    "text-gray-400",
  ],
  "widget/team-clock.tsx": ["py-14"],
};

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.name.endsWith(".tsx") && !entry.name.endsWith(".stories.tsx") ? [full] : [];
  });
}

const only = process.argv
  .slice(2)
  .filter((arg) => !arg.startsWith("--"))
  .map((arg) => arg.replace(/^(\.\/)?animata\//, ""));
const verbose = process.argv.includes("--verbose");
const report = [];
const used = new Set();

for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file);
  const category = rel.split(path.sep)[0];
  if (only.length && !only.some((prefix) => rel.startsWith(prefix))) continue;
  if (EXEMPT[rel] || category === "skeleton" || LOADING_SKELETONS.has(rel)) continue;
  const source = fs.readFileSync(file, "utf8");
  const issues = [];
  for (const rule of RULES) {
    if (rule.skipColor && COLOR_IS_THE_SUBJECT.has(category)) continue;
    if (rule.skipIn?.has(category)) continue;
    for (const found of source.matchAll(rule.pattern)) {
      const [match] = found;
      if (KNOWN[rel]?.includes(match)) used.add(`${rel} ${match}`);
      if (rule.allow?.(match, source) || KNOWN[rel]?.includes(match)) continue;
      if (isLoneStringValue(source, found.index, match.length)) continue;
      issues.push({ rule: rule.id, match });
    }
  }
  if (issues.length) report.push({ rel, issues });
}

const byRule = new Map();
for (const { issues } of report) {
  for (const { rule } of issues) byRule.set(rule, (byRule.get(rule) ?? 0) + 1);
}

report.sort((a, b) => b.issues.length - a.issues.length);
for (const { rel, issues } of report) {
  const counts = Object.entries(Object.groupBy(issues, (issue) => issue.rule))
    .map(([rule, list]) => `${rule} ${list.length}`)
    .join(", ");
  console.log(`${rel}  (${counts})`);
  if (verbose) {
    for (const { rule, match } of issues) console.log(`    ${rule}: ${match}`);
  }
}

console.log(`\n${report.length} files off the shared basics`);
for (const rule of RULES) {
  if (byRule.has(rule.id)) console.log(`  ${rule.id}: ${byRule.get(rule.id)}. ${rule.hint}`);
}
const stale = Object.entries(KNOWN)
  .filter(([rel]) => !only.length || only.some((prefix) => rel.startsWith(prefix)))
  .flatMap(([rel, values]) => values.map((value) => `${rel} ${value}`))
  .filter((entry) => !used.has(entry));
for (const entry of stale) console.log(`Stale KNOWN entry, remove it: ${entry}`);
process.exitCode = report.length || stale.length ? 1 : 0;
