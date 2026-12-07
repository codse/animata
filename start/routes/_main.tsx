import { createFileRoute, Outlet } from "@tanstack/react-router";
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
import libraryCss from "@/styles/library.css?url";
import transitionsCss from "@/styles/library-transitions.css?url";
import { fetchStaticData, readsStaticData } from "../lib/static-data";
import { getShell, type ShellData } from "../server/shell";

/** The library shell: sidebar, top bar and pager stay mounted while pages change under them. */
export const Route = createFileRoute("/_main")({
  loader: () => (readsStaticData ? fetchStaticData<ShellData>("shell", "") : getShell()),
  head: () => ({
    links: [
      { rel: "stylesheet", href: transitionsCss },
      { rel: "stylesheet", href: libraryCss },
    ],
  }),
  component: MainLayout,
});

function MainLayout() {
  const { collections, titles } = Route.useLoaderData();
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
          <ExitIntent />
        </ComponentChromeProvider>
        <SignupToast />
      </div>
    </CSPostHogProvider>
  );
}
