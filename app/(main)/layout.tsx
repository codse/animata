import { Suspense } from "react";
import "@/styles/library-transitions.css";
import "@/styles/library.css";
import { blogs } from "#site/content";
import { CSPostHogProvider } from "@/app/(main)/providers";
import {
  ComponentChromeProvider,
  ComponentPagerBar,
  SiteTopBar,
} from "@/components/component-chrome";
import { ExitIntent } from "@/components/exit-intent";
import { LibraryNavigation } from "@/components/library-navigation";
import { LibraryRoute } from "@/components/library-transitions";
import { SignupToast } from "@/components/signup-toast";
import { TailwindIndicator } from "@/components/tailwind-indicator";
import { getComponentLibrary } from "@/lib/component-library";
import { getLibraryCollections } from "@/lib/component-taxonomy";
import { getPublishedDocs } from "@/lib/published-docs";

/** Pages outside the docs and the blog, named in the top bar the way their headings name them. */
const pageTitles: Record<string, string> = {
  "/resources": "Resources",
  "/credits": "Inspiration",
  "/text-animations": "Text Animations",
};

export default function MainLayout({ children }: { children: React.ReactNode }) {
  // One object for the sidebar and the component bar, so the page payload carries it once.
  const collections = getLibraryCollections(getComponentLibrary());
  const titles = Object.fromEntries([
    ...getPublishedDocs().map((doc) => [doc.slug, doc.title]),
    ...blogs.map((blog) => [blog.slug, blog.title]),
    ...Object.entries(pageTitles),
  ]);
  return (
    <CSPostHogProvider>
      <div className="library-shell relative min-h-screen bg-background">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:p-3 focus:ring-2"
        >
          Skip to content
        </a>
        <Suspense>
          <LibraryNavigation collections={collections} />
        </Suspense>
        <ComponentChromeProvider collections={collections} titles={titles}>
          <div className="flex min-h-screen min-w-0 flex-col library-main">
            <SiteTopBar />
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
