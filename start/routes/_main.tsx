import { createFileRoute, Outlet, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { CSPostHogProvider } from "@/app/(main)/providers";
import {
  ComponentChromeProvider,
  ComponentPagerBar,
  SiteTopBar,
} from "@/components/component-chrome";
import { DeferredExitIntent, DeferredSignupToast } from "@/components/deferred-prompts";
import { LibraryNavigation } from "@/components/library-navigation";
import { LibraryRoute } from "@/components/library-transitions";
import { useFirstInteraction } from "@/hooks/use-first-interaction";
import docsCss from "@/styles/docs.css?url";
import libraryCss from "@/styles/library.css?url";
import transitionsCss from "@/styles/library-transitions.css?url";
import mdxCss from "@/styles/mdx.css?url";
import { fetchStaticData, readsStaticData } from "../lib/static-data";
import { loadStoryLoaders } from "../lib/story-preload";
import { getShell, type ShellData } from "../server/shell";

/** The library shell: sidebar, top bar and pager stay mounted while pages change under them. */
export const Route = createFileRoute("/_main")({
  loader: () => (readsStaticData ? fetchStaticData<ShellData>("shell", "") : getShell()),
  head: () => ({
    links: [
      { rel: "stylesheet", href: transitionsCss },
      { rel: "stylesheet", href: libraryCss },
      // Docs and component pages need these; loading them with the shell keeps the first move
      // to such a page from waiting on another round trip for its styles.
      { rel: "stylesheet", href: docsCss },
      { rel: "stylesheet", href: mdxCss },
    ],
  }),
  component: MainLayout,
});

/**
 * Once the reader has engaged and the page is quiet, the code every component page shares (the
 * page itself, the MDX runtime, the demo index) loads ahead, so the first move from a gallery or
 * the home page waits only for that page's own data and demo.
 */
function useWarmComponentPages() {
  const router = useRouter();
  const ready = useFirstInteraction();
  useEffect(() => {
    if (!ready) return;
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    if (connection?.saveData) return;
    const componentPage = router.routesById["/_main/docs/$"];
    if (componentPage) Promise.resolve(router.loadRouteChunk(componentPage)).catch(() => {});
    loadStoryLoaders().catch(() => {});
  }, [ready, router]);
}

function MainLayout() {
  const { collections, titles } = Route.useLoaderData();
  useWarmComponentPages();
  return (
    <CSPostHogProvider>
      <div className="library-shell relative min-h-screen bg-background">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:p-3 focus:ring-2"
        >
          Skip to content
        </a>
        <LibraryNavigation collections={collections} />
        <ComponentChromeProvider collections={collections} titles={titles}>
          <div className="flex min-h-screen min-w-0 flex-col library-main">
            <SiteTopBar />
            <LibraryRoute>
              <Outlet />
            </LibraryRoute>
            <ComponentPagerBar />
          </div>
          <DeferredExitIntent />
        </ComponentChromeProvider>
        <DeferredSignupToast />
      </div>
    </CSPostHogProvider>
  );
}
