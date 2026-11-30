import { Suspense } from "react";
import "@/styles/library-transitions.css";
import "@/styles/library.css";
import { CSPostHogProvider } from "@/app/(main)/providers";
import {
  ComponentChromeProvider,
  ComponentPagerBar,
  ComponentTopBar,
} from "@/components/component-chrome";
import { ExitIntent } from "@/components/exit-intent";
import { LibraryNavigation } from "@/components/library-navigation";
import { LibraryRoute } from "@/components/library-transitions";
import { SignupToast } from "@/components/signup-toast";
import { SiteHeader } from "@/components/site-header";
import { TailwindIndicator } from "@/components/tailwind-indicator";
import { getComponentLibrary } from "@/lib/component-library";
import { getLibraryCollections } from "@/lib/component-taxonomy";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  // One object for the sidebar and the component bar, so the page payload carries it once.
  const collections = getLibraryCollections(getComponentLibrary());
  return (
    <CSPostHogProvider>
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
          <LibraryNavigation collections={collections} />
        </Suspense>
        <ComponentChromeProvider collections={collections}>
          <div className="flex min-h-screen min-w-0 flex-col library-main">
            <SiteHeader />
            <ComponentTopBar />
            <LibraryRoute>{children}</LibraryRoute>
            <ComponentPagerBar />
          </div>
          <ExitIntent />
        </ComponentChromeProvider>
        <SignupToast />
      </div>
      <TailwindIndicator />
    </CSPostHogProvider>
  );
}
