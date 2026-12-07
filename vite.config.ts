import { fileURLToPath } from "node:url";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

const shim = (file: string) => fileURLToPath(new URL(`./start/shims/${file}`, import.meta.url));

export default defineConfig({
  server: { port: 3100 },
  resolve: {
    alias: [
      // Shared site code still imports next/*; on this build those resolve to router shims.
      { find: /^next\/link$/, replacement: shim("next-link.tsx") },
      { find: /^next\/navigation$/, replacement: shim("next-navigation.ts") },
      { find: /^next\/dynamic$/, replacement: shim("next-dynamic.tsx") },
      { find: /^next\/image$/, replacement: shim("next-image.tsx") },
      { find: /^next\/font\/google$/, replacement: shim("next-font-google.ts") },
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
      pages: [
        { path: "/search-nav.json", prerender: { enabled: true, outputPath: "/search-nav.json" } },
      ],
    }),
    viteReact(),
  ],
});
