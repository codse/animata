import { createServerFn } from "@tanstack/react-start";

/**
 * Everything one docs page renders. During the prerender it also writes the page's data to
 * /_data/docs/<slug>.json for client-side moves. The work lives in docs.server.ts, imported
 * inside the handler so none of it reaches the browser bundle.
 */
export const getDocPage = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const [{ loadDocPage }, { writeStaticData }] = await Promise.all([
      import("./docs.server"),
      import("./static-data"),
    ]);
    const page = await loadDocPage(slug);
    await writeStaticData("docs", slug, page);
    return page;
  });

export type DocPageData = Awaited<ReturnType<typeof getDocPage>>;
