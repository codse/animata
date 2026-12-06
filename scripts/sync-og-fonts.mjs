// Copy OG card fonts from @fontsource packages into public/og-fonts/ for offline Playwright renders.
// Run after `pnpm install` if packages change: pnpm og:fonts:sync

import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = join(ROOT, "public", "og-fonts");

const FILES = [400, 500, 600, 700].map((w) => [
  `@fontsource/urbanist/files/urbanist-latin-${w}-normal.woff2`,
  `urbanist-latin-${w}-normal.woff2`,
]);

mkdirSync(OUT, { recursive: true });
for (const [from, name] of FILES) {
  const src = join(ROOT, "node_modules", from);
  const dest = join(OUT, name);
  copyFileSync(src, dest);
  console.log(`  ${name}`);
}
console.log(`OG fonts synced -> ${OUT}`);
