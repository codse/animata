import { createRouter } from "@tanstack/react-router";
import { NavigationFallback } from "./lib/navigation-safety";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    scrollRestoration: true,
    // Pages are static: loaded data never goes stale while the tab is open.
    defaultStaleTime: Number.POSITIVE_INFINITY,
    defaultPreloadStaleTime: Number.POSITIVE_INFINITY,
    defaultPreload: "intent",
    defaultPreloadDelay: 0,
    // A page that can't be shown in place loads from the server instead.
    defaultErrorComponent: NavigationFallback,
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
