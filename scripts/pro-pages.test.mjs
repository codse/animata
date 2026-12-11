import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { hasFileFence, isProDoc, isProPage, parseFrontmatter } from "../lib/component-files.mjs";

const frontmatter = (value) => parseFrontmatter(`---\ntitle: Example\npro: ${value}\n---\n`);

test("pro: reads every YAML spelling of true", () => {
  for (const value of ["true", "true # gated", "!!bool true", '"true"', "yes", "on"]) {
    assert.equal(isProDoc(frontmatter(value)), true, value);
  }
});

test("free pages stay free", () => {
  for (const value of ["false", "false # free", "no"]) {
    assert.equal(isProDoc(frontmatter(value)), false, value);
  }
  assert.equal(isProDoc(parseFrontmatter("---\ntitle: Example\n---\n")), false);
});

test("a mounted page is Pro whatever its frontmatter says", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pro-pages-"));
  fs.mkdirSync(path.join(root, "pro"));
  fs.writeFileSync(
    path.join(root, "pro", "mounted.json"),
    JSON.stringify({ files: ["content/docs/background/example.mdx"] }),
  );
  assert.equal(isProPage(root, "background", "example", {}), true);
  assert.equal(isProPage(root, "background", "other", {}), false);
  fs.rmSync(root, { recursive: true, force: true });
});

test("file= fences are caught wherever they sit", () => {
  const fences = [
    "```tsx file=<rootDir>/animata/background/example.tsx\n```",
    "~~~tsx file=<rootDir>/animata/background/example.tsx\n~~~",
    "> ~~~tsx file=<rootDir>/animata/background/example.tsx\n> ~~~",
    ">> ```tsx file=<rootDir>/animata/background/example.tsx\n>> ```",
    "- item\n\n  ```tsx file=<rootDir>/animata/background/example.tsx\n  ```",
    "- ~~~tsx file=<rootDir>/animata/background/example.tsx\n  ~~~",
    "1. ```tsx file=<rootDir>/animata/background/example.tsx\n   ```",
    "* > ~~~tsx file=<rootDir>/animata/background/example.tsx\n  > ~~~",
    "```tsx file&#61;<rootDir>/animata/background/example.tsx\n```",
    "```tsx file&#x3D;<rootDir>/animata/background/example.tsx\n```",
    "<Tabs>\n\t````tsx file=<rootDir>/animata/background/example.tsx\n\t````\n</Tabs>",
  ];
  for (const fence of fences) assert.equal(hasFileFence(`# Page\n\n${fence}\n`), true, fence);
  assert.equal(hasFileFence("```tsx\nconst file = 1;\n```\nUse file= in docs."), false);
});
