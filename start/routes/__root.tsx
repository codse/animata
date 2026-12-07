/// <reference types="vite/client" />
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ThemeProvider } from "@/components/providers";
import { SmoothScroll } from "@/components/smooth-scroll";
import { siteConfig } from "@/config/site";
import fontsCss from "@/styles/fonts.css?url";
import globalsCss from "@/styles/globals.css?url";

const PRELOAD_FONTS = [
  "https://assets.animata.design/fonts/atipo/alcyone-regular.v2.woff2",
  "https://assets.animata.design/fonts/atipo/alcyone-medium.v2.woff2",
  "https://assets.animata.design/fonts/atipo/knile-bold.v2.woff2?r=1",
];

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Free Animated React Components | Animata" },
      { name: "description", content: siteConfig.description },
      { name: "theme-color", media: "(prefers-color-scheme: light)", content: "white" },
      { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "black" },
    ],
    links: [
      { rel: "preconnect", href: "https://assets.animata.design", crossOrigin: "anonymous" },
      ...PRELOAD_FONTS.map((href) => ({
        rel: "preload",
        href,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous" as const,
      })),
      { rel: "stylesheet", href: fontsCss },
      { rel: "stylesheet", href: globalsCss },
      { rel: "icon", href: "/favicon.ico" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootDocument,
  component: Outlet,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static, first-party bootstrap.
          dangerouslySetInnerHTML={{
            __html: `addEventListener("vite:preloadError",function(e){if(/\\.css$/.test(e.payload&&e.payload.message||""))e.preventDefault()});try{if(localStorage.getItem("animata:sidebar")==="collapsed")document.documentElement.dataset.sidebar="collapsed"}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-background font-sans antialiased">
        <SmoothScroll />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  );
}
