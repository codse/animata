import type { useRouter } from "next/navigation";
import { publishedStoryLoaders } from "@/lib/generated/published-loaders";

/** Fetch a page ahead, and on a component page its demo's code, so both show on the click. */
export function preloadPage(router: ReturnType<typeof useRouter>, href: string) {
  router.prefetch(href);
  const component = href.match(/^\/docs\/([^/?#]+\/[^/?#]+)$/)?.[1];
  if (component) publishedStoryLoaders[component]?.().catch(() => {});
}
