import { createServerFn } from "@tanstack/react-start";

/** A docs page without its Source tab, which loads on its own (see getDocSource). */
async function loadPage(slug: string) {
  const { loadDocPage } = await import("./docs.server");
  const page = await loadDocPage(slug);
  if (page.kind !== "component") return { page, source: null };
  const { source, ...rest } = page;
  return { page: { ...rest, hasSource: Boolean(source) }, source };
}

/**
 * Everything one docs page renders, except a component's Source tab. During the prerender it
 * also writes the page's data to /_data/docs/<slug>.json for client-side moves, and the Source
 * tab to /_data/docs-source/<slug>.json, which the page fetches once it is idle. The work lives
 * in docs.server.ts, imported inside the handler so none of it reaches the browser bundle.
 */
export const getDocPage = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const { writeStaticData } = await import("./static-data");
    const { page, source } = await loadPage(slug);
    await writeStaticData("docs", slug, page);
    if (source) await writeStaticData("docs-source", slug, source);
    return page;
  });

/** A component's Source tab (in development; the built site reads the prerendered file). */
export const getDocSource = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => (await loadPage(slug)).source);

export type DocPageData = Awaited<ReturnType<typeof getDocPage>>;
export type DocSourceData = NonNullable<Awaited<ReturnType<typeof getDocSource>>>;
