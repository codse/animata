type Loaders = Record<string, (() => Promise<unknown>) | undefined>;

let loaders: Loaders | undefined;
let request: Promise<Loaders> | undefined;

/** The slug-to-demo loader map. It stays out of the entry bundle and loads with the first component page. */
export function loadStoryLoaders() {
  request ??= import("@/lib/generated/published-loaders")
    .then((module) => {
      loaders = module.publishedStoryLoaders as Loaders;
      return loaders;
    })
    .catch((error) => {
      request = undefined;
      throw error;
    });
  return request;
}

/**
 * Starts a component page's demo code. Once the map is in, the request goes out in the same
 * task as the call, so it leaves alongside the page data instead of after the next render.
 */
export function preloadDocStory(slug: string): Promise<unknown> {
  if (loaders) return Promise.resolve(loaders[slug]?.()).catch(() => {});
  return loadStoryLoaders()
    .then((map) => map[slug]?.())
    .catch(() => {});
}
