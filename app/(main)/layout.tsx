import Link from "next/link";
import { Suspense } from "react";
import "@/styles/library-transitions.css";
import "@/styles/library.css";
import { CSPostHogProvider } from "@/app/(main)/providers";
import { LibraryNavigation } from "@/components/library-navigation";
import { LibraryRoute, LibraryTransitions } from "@/components/library-transitions";
import { SiteHeader } from "@/components/site-header";
import { TailwindIndicator } from "@/components/tailwind-indicator";
import { docsConfig } from "@/config/docs";
import { getComponentLibrary } from "@/lib/component-library";
import { getLibraryCollections } from "@/lib/component-taxonomy";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <CSPostHogProvider>
      <LibraryTransitions>
        <div
          style={{ "--site-header-height": "56px" }}
          className="library-shell relative min-h-screen bg-background"
        >
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:p-3 focus:ring-2"
          >
            Skip to content
          </a>
          <Suspense>
            <LibraryNavigation
              collections={getLibraryCollections(getComponentLibrary())}
              // Search needs titles and links only; keep the docs collection on the server.
              searchNav={{ mainNav: docsConfig.mainNav, sidebarNav: docsConfig.sidebarNav }}
            />
          </Suspense>
          <div className="flex min-h-screen min-w-0 flex-col library-main">
            <SiteHeader />
            <LibraryRoute>{children}</LibraryRoute>
            <footer className="mx-4 mt-12 flex flex-wrap items-center justify-between gap-3 border-t border-border py-6 text-xs text-muted-foreground sm:mx-7">
              <p>Animata · Open source</p>
              <div className="flex gap-5">
                <Link href="/docs">Documentation</Link>
                <Link href="/docs/contributing">Contribute</Link>
                <Link href="/resources">Resources</Link>
              </div>
            </footer>
          </div>
        </div>
      </LibraryTransitions>
      <TailwindIndicator />
    </CSPostHogProvider>
  );
}
