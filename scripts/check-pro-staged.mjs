// Pre-commit guard: a build with Animata Pro mounted must never leave Pro files or names in a
// commit. Refuses staged mounted files, and staged generated files that list components whose
// docs page is not part of this repository.
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

const staged = git("diff", "--cached", "--name-only", "--diff-filter=ACMR")
  .split("\n")
  .filter(Boolean);
const problems = [];

let mounted = [];
try {
  mounted = JSON.parse(fs.readFileSync("pro/mounted.json", "utf8")).files ?? [];
} catch {}
for (const file of staged) {
  if (file.startsWith("pro/") || mounted.includes(file)) problems.push(`${file} is a Pro file`);
}

const tracked = new Set(git("ls-files", "content/docs").split("\n"));
for (const file of staged.filter((name) => name.startsWith("lib/generated/"))) {
  const content = git("show", `:${file}`);
  for (const [, key] of content.matchAll(/^ {2}"([\w-]+\/[\w-]+)":/gm)) {
    if (!tracked.has(`content/docs/${key}.mdx`)) {
      problems.push(`${file} lists ${key}, which has no docs page in this repository`);
    }
  }
}

if (problems.length) {
  console.error(
    `[pro] not committing Pro content:\n  ${[...new Set(problems)].join("\n  ")}\n` +
      "Rebuild without Pro first: node scripts/pro.mjs unmount && pnpm build:assets",
  );
  process.exit(1);
}
