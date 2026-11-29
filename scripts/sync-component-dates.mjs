// Records the day each component page was first added, for the gallery's Newest sort.
// File times are useless for this: a fresh checkout stamps every file with the clone time.
// Existing entries are kept, so the script only fills in components added since the last run.
// Usage: node ./scripts/sync-component-dates.mjs
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const OUT = "config/component-dates.json";
const SKIP = new Set(["changelog", "contributing", "guides"]);

const dates = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, "utf8")) : {};

for (const category of fs.readdirSync("content/docs", { withFileTypes: true })) {
  if (!category.isDirectory() || SKIP.has(category.name)) continue;
  const dir = path.join("content/docs", category.name);
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith(".mdx") || file === "index.mdx") continue;
    const slug = `/docs/${category.name}/${file.replace(/\.mdx$/, "")}`;
    if (dates[slug]) continue;
    const log = execFileSync(
      "git",
      ["log", "--follow", "--diff-filter=A", "--format=%as", "--", path.join(dir, file)],
      { encoding: "utf8" },
    ).trim();
    // Not committed yet: it is the newest component there is.
    dates[slug] = log.split("\n").at(-1) || new Date().toISOString().slice(0, 10);
  }
}

const sorted = Object.fromEntries(Object.entries(dates).sort(([a], [b]) => a.localeCompare(b)));
fs.writeFileSync(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
console.log(`${Object.keys(sorted).length} component dates in ${OUT}`);
