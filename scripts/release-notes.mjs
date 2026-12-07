#!/usr/bin/env node
/**
 * Builds the GitHub release notes for a release.
 *
 * Reads GitHub's generated notes (the pull request list) on stdin and prints notes that open
 * with the site changelog's summary for each month in the release, then group the pull
 * requests by the type in their conventional title: new components, features, fixes, docs,
 * and a folded list of tooling and maintenance. Untyped titles count as features.
 *
 * Usage: node scripts/release-notes.mjs --since 2026-11-26 [--changelog path] < generated.md
 *   --since      date of the previous release (YYYY-MM-DD); months from then on are summarised
 *   --changelog  tier-1 changelog page, default content/docs/changelog/index.mdx
 *   --site       site origin for links, default https://animata.design
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

const { values } = parseArgs({
  options: {
    since: { type: "string" },
    changelog: { type: "string", default: "content/docs/changelog/index.mdx" },
    site: { type: "string", default: "https://animata.design" },
  },
});
if (!values.since || !/^\d{4}-\d{2}-\d{2}$/.test(values.since)) {
  console.error("Pass --since YYYY-MM-DD, the date of the previous release.");
  process.exit(1);
}
const site = values.site.replace(/\/$/, "");
const absolute = (text) => text.replace(/\]\(\/(?!\/)/g, `](${site}/`);

// --- Highlights: one paragraph per changelog month since the previous release ---------------

const sinceMonth = values.since.slice(0, 7);
const changelog = readFileSync(values.changelog, "utf8");
const [recent, archive = ""] = changelog.split(/^## All releases/m);
const months = [];
for (const section of recent.split(/^### /m).slice(1)) {
  const [heading, ...rest] = section.split("\n");
  const month = heading.match(/\/docs\/changelog\/(\d{4}-\d{2})/)?.[1];
  if (!month || month < sinceMonth) continue;
  const body = rest
    .join("\n")
    .replace(/^---[\s\S]*$/m, "")
    .trim();
  if (body) months.push({ month, heading: absolute(heading.trim()), body: absolute(body) });
}
// Older months live only as a table row under "All releases": use the row's highlights.
for (const row of archive.split("\n")) {
  const cells = row.match(
    /^\|\s*(\[[^\]]+\]\(\/docs\/changelog\/(\d{4}-\d{2})\))\s*\|\s*(.+?)\s*\|\s*$/,
  );
  if (!cells || cells[2] < sinceMonth || months.some((m) => m.month === cells[2])) continue;
  months.push({ month: cells[2], heading: absolute(cells[1]), body: `${absolute(cells[3])}.` });
}
months.sort((a, b) => b.month.localeCompare(a.month));

// --- Pull requests, grouped by the type in their conventional title -------------------------

const generated = readFileSync(0, "utf8");
const line = /^\* (.+) by (@[\w-]+(?:\[bot\])?) in (https:\/\/\S+\/pull\/(\d+))\s*$/;
const groups = { components: [], features: [], fixes: [], docs: [], other: [] };
const maintenance = new Set(["chore", "ci", "build", "refactor", "test", "style", "revert"]);
for (const raw of generated.split("\n")) {
  const match = raw.match(line);
  if (!match) continue;
  const [, title, author, , number] = match;
  const typed = title.match(/^(\w+)(?:\(([^)]*)\))?!?:\s*(.+)$/);
  const type = typed?.[1].toLowerCase() ?? "";
  const scope = typed?.[2]?.toLowerCase() ?? "";
  const text = typed ? typed[3] : title;
  const entry = `- ${text[0].toUpperCase()}${text.slice(1)} (#${number}, ${author})`;
  // Production syncs from before releases were cut from main carry no change of their own.
  if (/^(sync|deploy)\b.*\bprod/i.test(text) || maintenance.has(type) || scope.startsWith("deps")) {
    groups.other.push(entry);
  } else if (type === "feat" && !scope && /^add\b/i.test(text)) groups.components.push(entry);
  else if (type === "fix") groups.fixes.push(entry);
  else if (type === "docs") groups.docs.push(entry);
  else groups.features.push(entry);
}
const contributors = generated.match(
  /## New Contributors[\s\S]*?(?=\n\n\*\*Full Changelog|$)/,
)?.[0];
const fullChangelog = generated.match(/\*\*Full Changelog\*\*:.*$/m)?.[0];

// --- Output ----------------------------------------------------------------------------------

const out = [];
if (months.length) {
  out.push("## Highlights", "");
  for (const { heading, body } of months) out.push(`### ${heading}`, "", body, "");
  out.push(`Full write-ups: [changelog](${site}/docs/changelog).`, "");
}
const section = (title, entries) => {
  if (entries.length) out.push(`## ${title}`, "", ...entries, "");
};
section("New components", groups.components);
section("Features and improvements", groups.features);
section("Fixes", groups.fixes);
section("Docs", groups.docs);
if (groups.other.length) {
  out.push(
    "<details>",
    `<summary>Tooling and maintenance (${groups.other.length})</summary>`,
    "",
    ...groups.other,
    "",
    "</details>",
    "",
  );
}
if (contributors) out.push(contributors.trim(), "");
if (fullChangelog) out.push(fullChangelog);
process.stdout.write(`${out.join("\n").trim()}\n`);
