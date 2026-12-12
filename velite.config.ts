import fs from "node:fs";
import { defineCollection, defineConfig, s } from "velite";
import { buildPublishedLoaders } from "./scripts/build-published-loaders.js";
import { buildStoryProps } from "./scripts/build-story-props.js";

function getDateModified(data: { dateModified?: string; date?: string; path: string }) {
  return (
    data.dateModified ??
    data.date ??
    (() => {
      try {
        return fs.statSync(`content/${data.path}.mdx`).mtime.toISOString();
      } catch {
        return new Date().toISOString();
      }
    })()
  );
}

const contentSchema = s.object({
  title: s.string(),
  description: s.string(),
  seoTitle: s.string().optional(),
  seoDescription: s.string().optional(),
  date: s.isodate().optional(),
  published: s.boolean().default(true),
  links: s
    .object({
      doc: s.string().optional(),
      api: s.string().optional(),
    })
    .optional(),
  featured: s.boolean().default(false),
  toc: s.boolean().default(true),
  /** The component changes layout at breakpoints; its stage offers Desktop, Tablet and Phone. */
  responsive: s.boolean().default(false),
  previews: s.array(s.string()).optional(),
  /** `fill` lets the demo cover the whole preview stage, edge to edge, instead of sitting centred. */
  stage: s.enum(["fit", "fill"]).default("fit"),
  author: s.string().optional(),
  /** Part of Animata Pro: the page and preview are public, the source needs a Pro token. */
  pro: s.boolean().default(false),
  video: s.string().optional(),
  labels: s.array(s.string()).optional(),
  collection: s.enum(["landing-pages", "marketing", "dashboards"]).optional(),
  section: s.string().optional(),
  dateModified: s.isodate().optional(),
  path: s.path(),
  content: s.markdown(),
  body: s.raw(),
});

/** Pages that scripts/pro.mjs mounted from the Pro repository: Pro whatever their frontmatter says. */
function mountedProPages(): Set<string> {
  try {
    const manifest = JSON.parse(fs.readFileSync("pro/mounted.json", "utf8"));
    return new Set(
      (manifest.files as string[])
        .filter((file) => file.endsWith(".mdx"))
        .map((file) => file.replace(/^content\//, "").replace(/\.mdx$/, "")),
    );
  } catch {
    return new Set();
  }
}
const MOUNTED_PRO = mountedProPages();

const docs = defineCollection({
  name: "Doc",
  pattern: "docs/**/*.mdx",
  schema: contentSchema.transform((data) => {
    const dateModified = getDateModified(data);
    return {
      ...data,
      pro: data.pro || MOUNTED_PRO.has(data.path),
      url: `/${data.path}`,
      image: `/api/og?title=${encodeURI(data.title)}`,
      slug: `/${data.path}`,
      slugAsParams: data.path.split("/").slice(1).join("/"),
      dateModified,
    };
  }),
});

const blogs = defineCollection({
  name: "Blog",
  pattern: "blog/**/*.mdx",
  schema: contentSchema.transform((data) => {
    const dateModified = getDateModified(data);
    return {
      ...data,
      url: `/${data.path}`,
      image: `/api/og?title=${encodeURI(data.title)}`,
      slug: `/${data.path}`,
      slugAsParams: data.path.split("/").slice(1).join("/"),
      dateModified,
    };
  }),
});

export default defineConfig({
  root: "content",
  output: {
    data: ".velite",
    assets: "public/static",
    base: "/static/",
    name: "[name]-[hash:6].[ext]",
    clean: true,
  },
  collections: { docs, blogs },
  complete: () => {
    buildPublishedLoaders();
    buildStoryProps();
  },
});
