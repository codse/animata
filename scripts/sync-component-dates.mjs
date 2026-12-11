// Records the day each component page was first added, for the gallery's Newest sort.
// File times are useless for this: a fresh checkout stamps every file with the clone time.
// Existing entries are kept, so the script only fills in components added since the last run.
// Usage: node ./scripts/sync-component-dates.mjs
//        node ./scripts/sync-component-dates.mjs --check   (the build: fail if a published one is missing)
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { isProPage, parseFrontmatter } from "../lib/component-files.mjs";

const OUT = "config/component-dates.json";
const SKIP = new Set(["changelog", "contributing", "guides"]);

const dates = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};
const check = process.argv.includes("--check");
const missing = [];

/** A real YYYY-MM-DD day: Date would quietly turn 2026-02-30 into March 2. */
function isCalendarDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return false;
  const day = new Date(Date.UTC(+match[1], +match[2] - 1, +match[3]));
  return day.toISOString().slice(0, 10) === match.slice(1, 4).join("-");
}

for (const category of fs.readdirSync("content/docs", { withFileTypes: true })) {
  if (!category.isDirectory() || SKIP.has(category.name)) continue;
  const dir = path.join("content/docs", category.name);
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".mdx") || file === "index.mdx") continue;
    const slug = `/docs/${category.name}/${file.replace(/\.mdx$/, "")}`;
    if (dates[slug]) continue;
    // Pro pages come from another repository and give their added day in `date:`.
    const fm = parseFrontmatter(fs.readFileSync(path.join(dir, file), "utf8"));
    if (isProPage(process.cwd(), category.name, file.replace(/\.mdx$/, ""), fm)) {
      if (!isCalendarDate(String(fm.date ?? ""))) missing.push(`${slug} (Pro: needs date:)`);
      continue;
    }
    if (check) {
      const source = fs.readFileSync(path.join(dir, file), "utf8");
      if (!/^published:\s*false\s*$/m.test(source)) missing.push(slug);
      continue;
    }
    const log = execFileSync(
      "git",
      ["log", "--follow", "--diff-filter=A", "--format=%as", "--", path.join(dir, file)],
      { encoding: "utf8" },
    ).trim();
    // Not committed yet: it is the newest component there is.
    dates[slug] = log.split("\n").at(-1) || new Date().toISOString().slice(0, 10);
  }
}

if (check) {
  if (missing.length) {
    console.error(
      `No added date for ${missing.length} published component(s):\n  ${missing.join("\n  ")}\n` +
        "Run `pnpm sync:component-dates` and commit config/component-dates.json.",
    );
    process.exit(1);
  }
  console.log("Every published component has an added date.");
  process.exit(0);
}

const sorted = Object.fromEntries(Object.entries(dates).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${Object.keys(sorted).length} component dates in ${OUT}`);
