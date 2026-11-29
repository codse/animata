import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans } from "next/font/google";

import { ThemeProvider } from "@/components/providers";
import { SmoothScroll } from "@/components/smooth-scroll";
import { siteConfig } from "@/config/site";
import { brandFont } from "@/lib/brand-font";

import "@/styles/fonts.css";
import "@/styles/globals.css";

const PRELOAD_FONTS = [
  "https://assets.animata.design/fonts/atipo/alcyone-regular.v2.woff2",
  "https://assets.animata.design/fonts/atipo/alcyone-medium.v2.woff2",
  "https://assets.animata.design/fonts/atipo/knile-bold.v2.woff2?r=1",
];

const ibmPlex = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ibm-plex",
  // Fallback behind Alcyone; preloading it would compete with the fonts that render.
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: `Free Animated React Components | ${siteConfig.name}`,
    template: `%s | ${siteConfig.name}`,
  },
  metadataBase: new URL(siteConfig.url),
  description: siteConfig.description,
  keywords: [
    "Animation",
    "Interactive",
    "shadcn ui",
    "Next.js",
    "React",
    "Tailwind CSS",
    "Server Components",
    "Radix UI",
  ],
  authors: [
    {
      name: "codse",
      url: "https://codse.com",
    },
  ],
  creator: "Codse Team",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteConfig.url,
    title: siteConfig.name,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [
      {
        url: siteConfig.ogImage,
        width: 1200,
        height: 630,
        alt: siteConfig.name,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
    creator: "@animata.design",
  },
  icons: {
    icon: "/favicon.ico",
    shortcut: "/favicon-16x16.png",
    apple: "/apple-touch-icon.png",
  },
  manifest: `${siteConfig.url}/site.webmanifest`,
};

// The site is a static export. Prerender query-driven views (navigation, gallery filters)
// in their default state instead of leaving them out of the HTML until hydration.
export const dynamic = "force-static";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
};

interface RootLayoutProps {
  children: React.ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${ibmPlex.variable} ${brandFont.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://assets.animata.design" crossOrigin="anonymous" />
        {/* Fonts used above the fold. URLs must match styles/fonts.css exactly. */}
        {PRELOAD_FONTS.map((href) => (
          <link
            key={href}
            rel="preload"
            href={href}
            as="font"
            type="font/woff2"
            crossOrigin="anonymous"
          />
        ))}
        {/* Before first paint: hide a filtered gallery until it hydrates with the URL's filters, and
            restore a collapsed sidebar. */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static, first-party bootstrap.
          dangerouslySetInnerHTML={{
            __html: `if(/^\\/(components\\/?)?$/.test(location.pathname)&&/[?&](collection|section|q|sort)=/.test(location.search))document.documentElement.dataset.browseQuery="";try{if(localStorage.getItem("animata:sidebar")==="collapsed")document.documentElement.dataset.sidebar="collapsed"}catch(e){}`,
          }}
        />
      </head>
      <body className={"min-h-screen bg-background font-sans antialiased"}>
        <SmoothScroll />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
