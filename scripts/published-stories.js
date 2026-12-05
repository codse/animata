import fs from "node:fs";
import path from "node:path";

/** Demo files published by MDX: a doc with a <ComponentPreview> and no `published: false`. */
export function publishedStories(root = process.cwd()) {
  const stories = new Set();
  function visit(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        visit(file);
        continue;
      }
      if (!file.endsWith(".mdx")) continue;
      const source = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
      const frontmatter = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
      if (/^published:\s*false\s*$/m.test(frontmatter)) continue;
      if (!source.includes("<ComponentPreview")) continue;
      const relative = path.relative(path.join(root, "content/docs"), file);
      const story = relative.replace(/\.mdx$/, ".stories.tsx");
      if (!fs.existsSync(path.join(root, "animata", story))) {
        throw new Error(`Published component is missing its story: ${relative}`);
      }
      // Story ids use forward slashes on every platform; the existence check above stays native.
      stories.add(`../animata/${story.split(path.sep).join("/")}`);
    }
  }
  visit(path.join(root, "content/docs"));
  return [...stories].sort();
}
