import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve("animata");

/** Values that scale with their container rather than sitting on a fixed step. */
const PROPORTIONAL = /\[[^\]]*(?:cqi|cqw|cqh|em|%)\]$/;

/**
 * The shared basics every component draws from. Values come from the shadcn theme, so a
 * component picks up the radius, colors and shadows of the app it is installed into.
 */
const RULES = [
  {
    id: "radius",
    pattern: /\brounded(?:-[trblse]{1,2})?(?:-(2xl|3xl|4xl|\[[^\]]+\]))?(?=[\s"'`:]|$)/g,
    allow: (match) => /-(none|sm|md|lg|xl|full)$/.test(match) || PROPORTIONAL.test(match),
    hint: "Use rounded-md (controls), rounded-lg (inner surfaces), rounded-xl (surfaces), rounded-full (pills).",
  },
  {
    id: "neutral",
    pattern:
      /\b(?:bg|text|border|ring|fill|stroke|from|via|to|divide|outline)-(?:(?:gray|zinc|slate|neutral|stone)-\d{2,3}|white|black)(?:\/\d+)?\b/g,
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
    allow: (match) => match.startsWith("shadow-[inset"),
    hint: "Use shadow-sm at rest and shadow-lg for floating layers.",
  },
  {
    id: "spacing",
    pattern:
      /\b(?:p|px|py|pt|pb|pl|pr|gap|gap-x|gap-y)-(?:5|7|9|10|11|12|14|16|\[[^\]]+\])(?=[\s"'`]|$)/g,
    allow: (match) => PROPORTIONAL.test(match),
    hint: "Use the 1, 1.5, 2, 3, 4, 6, 8 steps.",
    skipIn: new Set(["hero", "section"]),
  },
  {
    id: "weight",
    pattern: /\bfont-(?:black|extrabold|light|thin)\b/g,
    hint: "Use font-medium for labels and font-semibold for headings.",
    skipIn: new Set(["text"]),
  },
];

/** Where color is the effect itself, color rules do not apply. */
const COLOR_IS_THE_SUBJECT = new Set(["background", "text", "preloader"]);

/** Components that recreate a known look on purpose. Reason shown in the report. */
const EXEMPT = {
  "button/algolia-blue-button.tsx": "recreates a brand button",
  "button/algolia-white-button.tsx": "recreates a brand button",
  "button/duolingo.tsx": "recreates a brand button",
  "card/github-card-shiny.tsx": "recreates a brand card",
  "card/github-card-skew.tsx": "recreates a brand card",
  "card/collab-card.tsx": "dark editor canvas with collaborator colors",
  "card/led-board.tsx": "physical LED panel",
};

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.name.endsWith(".tsx") && !entry.name.endsWith(".stories.tsx") ? [full] : [];
  });
}

const only = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const verbose = process.argv.includes("--verbose");
const report = [];

for (const file of walk(ROOT)) {
  const rel = path.relative(ROOT, file);
  const category = rel.split(path.sep)[0];
  if (only.length && !only.some((prefix) => rel.startsWith(prefix))) continue;
  if (EXEMPT[rel] || category === "skeleton") continue;
  const source = fs.readFileSync(file, "utf8");
  const issues = [];
  for (const rule of RULES) {
    if (rule.skipColor && COLOR_IS_THE_SUBJECT.has(category)) continue;
    if (rule.skipIn?.has(category)) continue;
    for (const [match] of source.matchAll(rule.pattern)) {
      if (rule.allow?.(match)) continue;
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
process.exitCode = report.length ? 1 : 0;
