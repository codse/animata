import { createServerFn } from "@tanstack/react-start";

/** One blog post; also written to /_data/blog/<slug>.json for client-side moves. */
export const getBlogPage = createServerFn({ method: "GET" })
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const [{ loadBlogPage }, { writeStaticData }] = await Promise.all([
      import("./blog.server"),
      import("./static-data"),
    ]);
    const page = await loadBlogPage(slug);
    await writeStaticData("blog", slug, page);
    return page;
  });

export type BlogPageData = Awaited<ReturnType<typeof getBlogPage>>;
