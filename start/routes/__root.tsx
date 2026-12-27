/// <reference types="vite/client" />
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { NotFoundPage } from "@/components/not-found-page";
import { ThemeProvider } from "@/components/providers";
import { SmoothScroll } from "@/components/smooth-scroll";
import { siteConfig } from "@/config/site";
import {
  componentCategories,
  componentGroups,
  getCollectionHref,
  renamedCategories,
} from "@/lib/component-taxonomy";
import fontsCss from "@/styles/fonts.css?url";
import globalsCss from "@/styles/globals.css?url";
import nextFontsCss from "../fonts.css?url";
import { RouteAnnouncer } from "../lib/navigation-safety";

const PRELOAD_FONTS = [
  "https://assets.animata.design/fonts/atipo/alcyone-regular.v2.woff2",
  "https://assets.animata.design/fonts/atipo/alcyone-medium.v2.woff2",
  "https://assets.animata.design/fonts/atipo/knile-bold.v2.woff2?r=1",
];

/** JSON that is safe inside an inline script: nothing in it can close the tag or end a line. */
function scriptJson(value: unknown) {
  return JSON.stringify(value).replace(
    /[<>&/\u2028\u2029]/g,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
  );
}

/** Old gallery filters and the paths that replaced them, for the bootstrap script. */
const legacyBrowsePaths = {
  s: Object.fromEntries(
    [...Object.keys(componentCategories), ...Object.keys(renamedCategories)].map((slug) => {
      const category = renamedCategories[slug] ?? slug;
      return [slug, getCollectionHref(componentCategories[category].group, category)];
    }),
  ),
  c: Object.fromEntries(componentGroups.map((group) => [group.slug, group.href])),
};

/**
 * Before first paint: ignore a failed CSS preload (a blocked web font import must not break the
 * page), send an old filtered gallery link (?collection=…&section=…) to its path, hide a sorted
 * gallery until it hydrates with the URL's sort, and restore a collapsed sidebar. On /pro, take the
 * checkout to open (?_ptxn=…) out of the address, so analytics and ads never see it.
 */
const BOOTSTRAP = `addEventListener("vite:preloadError",function(e){if(/\\.css$/.test(e.payload&&e.payload.message||""))e.preventDefault()});(function(){var p=new URLSearchParams(location.search),m=${scriptJson(legacyBrowsePaths)},t=/^\\/(components\\/?)?$/.test(location.pathname)&&(m.s[p.get("section")]||m.c[p.get("collection")]);if(t){p.delete("section");p.delete("collection");var q=p.toString();location.replace(t+(q?"?"+q:""));return}if(/^\\/((components|effects|sections)(\\/[^/]+)?\\/?|pro\\/all)?$/.test(location.pathname)&&/[?&](q|sort)=/.test(location.search))document.documentElement.dataset.browseQuery="";if(/^\\/pro\\/?$/.test(location.pathname)&&p.get("_ptxn")){window.animataCheckout=p.get("_ptxn");p.delete("_ptxn");q=p.toString();history.replaceState(null,"",location.pathname+(q?"?"+q:"")+location.hash)}})();if(/(^|; *)animata_pro=1(;|$)/.test(document.cookie))document.documentElement.dataset.pro="";try{if(localStorage.getItem("animata:sidebar")==="collapsed")document.documentElement.dataset.sidebar="collapsed"}catch(e){}`;

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Free Animated React Components | Animata" },
      { name: "description", content: siteConfig.description },
      { name: "author", content: "codse" },
      { name: "creator", content: "Codse Team" },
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
      { rel: "stylesheet", href: nextFontsCss },
      { rel: "stylesheet", href: fontsCss },
      { rel: "stylesheet", href: globalsCss },
      { rel: "icon", href: "/favicon.ico" },
      { rel: "shortcut icon", href: "/favicon-16x16.png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "author", href: "https://codse.com" },
      { rel: "manifest", href: `${siteConfig.url}/site.webmanifest` },
    ],
  }),
  shellComponent: RootDocument,
  component: Outlet,
  notFoundComponent: NotFoundPage,
});

function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* biome-ignore lint/style/noHeadElement: this is the document shell, not a Next page. */}
      <head>
        <HeadContent />
        {/* Written here: head tags with the same name are merged, and both colours are needed. */}
        <meta name="theme-color" media="(prefers-color-scheme: light)" content="white" />
        <meta name="theme-color" media="(prefers-color-scheme: dark)" content="black" />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static, first-party bootstrap.
          dangerouslySetInnerHTML={{
            __html: BOOTSTRAP,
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
        <RouteAnnouncer />
        <Scripts />
      </body>
    </html>
  );
}
