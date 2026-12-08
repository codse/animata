import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const shim = (file: string) => fileURLToPath(new URL(`./start/shims/${file}`, import.meta.url));

/**
 * Browser code reads only titles and paths from the content collections (sidebar, pager). The
 * client build gets published entries with those fields alone, rebuilt from compact rows; page
 * bodies reach the browser as each page's own data.
 */
function slimContentForClient(): Plugin {
  const read = (file: string) =>
    (JSON.parse(readFileSync(file, "utf8")) as Record<string, string & boolean>[]).filter(
      (item) => item.published,
    );
  return {
    name: "animata:slim-content",
    enforce: "pre",
    applyToEnvironment: (environment) => environment.name === "client",
    load(id) {
      if (!/\/\.velite\/index\.js$/.test(id)) return null;
      const dir = id.replace(/index\.js$/, "");
      const docs = read(`${dir}docs.json`).map((doc) => [doc.title, doc.slugAsParams]);
      const blogs = read(`${dir}blogs.json`).map((blog) => [
        blog.title,
        blog.slugAsParams,
        blog.date,
      ]);
      return `const entry = (base, title, slugAsParams, date) => {
  const slug = slugAsParams ? base + "/" + slugAsParams : base;
  return { title, slug, slugAsParams, published: true, url: slug, path: slug.slice(1), date };
};
export const docs = ${JSON.stringify(docs)}.map(([t, s]) => entry("/docs", t, s));
export const blogs = ${JSON.stringify(blogs)}.map(([t, s, d]) => entry("/blog", t, s, d));
`;
    },
  };
}

/** Every /demo/<group>/<item> page, read from the demo list without loading its components. */
function demoPagePaths() {
  const source = readFileSync("app/demo/demos.ts", "utf8");
  const paths: string[] = [];
  let group = "";
  for (const [, indent, slug] of source.matchAll(/^( +)slug: "([^"]+)"/gm)) {
    if (indent.length === 4) group = slug;
    else if (group) paths.push(`/demo/${group}/${slug}`);
  }
  return paths;
}

export default defineConfig({
  server: { port: 3100 },
  build: { sourcemap: process.env.BUILD_SOURCEMAP === "1" },
  // Bundled for the server too: its CommonJS entry loses the default export under Node.
  ssr: { noExternal: ["react-wrap-balancer"] },
  resolve: {
    alias: [
      // Shared site code still imports next/*; on this build those resolve to router shims.
      { find: /^next\/link$/, replacement: shim("next-link.tsx") },
      { find: /^next\/navigation$/, replacement: shim("next-navigation.ts") },
      { find: /^next\/dynamic$/, replacement: shim("next-dynamic.tsx") },
      { find: /^next\/image$/, replacement: shim("next-image.tsx") },
      { find: /^next\/font\/google$/, replacement: shim("next-font-google.ts") },
      // Server-only MDX helpers that the shared MDX component map names.
      { find: /^@\/components\/category-index$/, replacement: shim("category-index.tsx") },
      { find: /^@\/components\/framework-docs$/, replacement: shim("framework-docs.tsx") },
    ],
  },
  define: {
    "process.env.NEXT_PUBLIC_APP_URL": JSON.stringify(process.env.NEXT_PUBLIC_APP_URL ?? ""),
    "process.env.NEXT_PUBLIC_PLUNK_API_KEY": JSON.stringify(
      process.env.NEXT_PUBLIC_PLUNK_API_KEY ?? "",
    ),
    "process.env.NEXT_PUBLIC_POSTHOG_HOST": JSON.stringify(
      process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "",
    ),
    "process.env.NEXT_PUBLIC_POSTHOG_KEY": JSON.stringify(
      process.env.NEXT_PUBLIC_POSTHOG_KEY ?? "",
    ),
    "process.env.NEXT_PUBLIC_PREVIEW_MEDIA_BASE": JSON.stringify(
      process.env.NEXT_PUBLIC_PREVIEW_MEDIA_BASE ?? "",
    ),
    "process.env.NEXT_PUBLIC_PREVIEW_STALE": JSON.stringify(
      process.env.NEXT_PUBLIC_PREVIEW_STALE ?? "",
    ),
  },
  plugins: [
    slimContentForClient(),
    tsconfigPaths(),
    tanstackStart({
      srcDirectory: "start",
      prerender: {
        enabled: true,
        crawlLinks: true,
        autoSubfolderIndex: false,
        concurrency: 8,
        failOnError: false,
      },
      // Files that no page links to, so the crawl would not find them.
      pages: [
        "/search-nav.json",
        "/robots.txt",
        "/sitemap.xml",
        "/frame",
        "/404",
        ...demoPagePaths(),
      ].map((path) => ({
        path,
        prerender: { enabled: true, outputPath: path.includes(".") ? path : `${path}.html` },
      })),
    }),
    viteReact(),
  ],
});
