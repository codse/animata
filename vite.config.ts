import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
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
/**
 * Writes /_data/preloads/docs.json: the files a docs page needs beyond the shell (its route code,
 * the modules that code imports, and its CSS). The gallery prefetches them once the network is
 * still, so the first click into a component downloads only that component.
 */
function docsRoutePreloads(): Plugin {
  return {
    name: "animata:docs-route-preloads",
    applyToEnvironment: (environment) => environment.name === "client",
    generateBundle(_options, bundle) {
      const chunks = Object.values(bundle).filter((file) => file.type === "chunk");
      const route = chunks.find((chunk) =>
        /routes\/_main\/docs\/\$\.tsx\?tsr-split/.test(chunk.facadeModuleId ?? ""),
      );
      if (!route) return;
      const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
      const entries = new Set(chunks.filter((chunk) => chunk.isEntry).map((c) => c.fileName));
      const files = new Set<string>();
      const visit = (name: string) => {
        if (files.has(name) || entries.has(name)) return;
        files.add(name);
        const chunk = byName.get(name);
        if (!chunk) return;
        for (const css of chunk.viteMetadata?.importedCss ?? []) files.add(css);
        for (const imported of chunk.imports) visit(imported);
      };
      visit(route.fileName);
      this.emitFile({
        type: "asset",
        fileName: "_data/preloads/docs.json",
        source: JSON.stringify([...files].map((file) => `/${file}`)),
      });
    },
  };
}

/**
 * Adds the pages that only send visitors on (/demos, /demo, /demo/fullscreen) to _redirects, so
 * the host answers with a redirect instead of a copy of the target page.
 */
function demoRedirects(): Plugin {
  return {
    name: "animata:demo-redirects",
    applyToEnvironment: (environment) => environment.name === "client",
    async generateBundle() {
      const { DEFAULT_DEMO } = await import("./app/demo/default-demo");
      const { group, item } = DEFAULT_DEMO;
      const lines = [
        `/demos /demos/${group}/${item} 302`,
        `/demo /demo/${group}/${item} 302`,
        `/demo/ /demo/${group}/${item} 302`,
        `/demo/fullscreen /demo/${group}/${item}?fullscreen=1 302`,
      ];
      const existing = readFileSync(new URL("./public/_redirects", import.meta.url), "utf8");
      this.emitFile({
        type: "asset",
        fileName: "_redirects",
        source: `${existing.trimEnd()}\n\n# Pages that only send visitors on.\n${lines.join("\n")}\n`,
      });
    },
  };
}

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

const PUBLIC_ENV = [
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_PLUNK_API_KEY",
  "NEXT_PUBLIC_POSTHOG_HOST",
  "NEXT_PUBLIC_POSTHOG_KEY",
  "NEXT_PUBLIC_PREVIEW_MEDIA_BASE",
  "NEXT_PUBLIC_PREVIEW_STALE",
] as const;

/**
 * Public values for the bundle: shell variables win over .env files, as with Next. The stale
 * preview list comes from build:assets (.preview-stale.json). Prerender runs in this process, so
 * the values are copied into process.env for server code too.
 */
function publicEnv(mode: string): Record<string, string | undefined> {
  const env = { ...loadEnv(mode, process.cwd(), "NEXT_PUBLIC_"), ...process.env };
  if (!env.NEXT_PUBLIC_PREVIEW_STALE && existsSync(".preview-stale.json")) {
    const stale = JSON.parse(readFileSync(".preview-stale.json", "utf8")) as string[];
    env.NEXT_PUBLIC_PREVIEW_STALE = stale.join(",");
  }
  for (const key of PUBLIC_ENV) if (env[key] !== undefined) process.env[key] = env[key];
  return env;
}

/** The Pro page only exists when Pro components are mounted (scripts/pro.mjs). */
const PRO_MOUNTED = existsSync("pro/mounted.json");

export default defineConfig(({ mode }) => ({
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
  define: Object.fromEntries(
    PUBLIC_ENV.map((key) => [`process.env.${key}`, JSON.stringify(publicEnv(mode)[key] ?? "")]),
  ),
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
        // Static routes are found on their own, so /pro is left out here when Pro is not mounted.
        filter: ({ path }) => PRO_MOUNTED || !/^\/pro(\.html)?$/.test(path),
      },
      // Files that no page links to, so the crawl would not find them.
      pages: [
        "/search-nav.json",
        "/robots.txt",
        "/sitemap.xml",
        "/frame",
        "/404",
        ...(PRO_MOUNTED ? ["/pro"] : []),
        ...demoPagePaths(),
      ].map((path) => ({
        path,
        prerender: { enabled: true, outputPath: path.includes(".") ? path : `${path}.html` },
      })),
    }),
    viteReact(),
    docsRoutePreloads(),
    demoRedirects(),
  ],
}));
