import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import CarbonAds from "@/components/ads";
import { ComponentWorkbench } from "@/components/component-workbench";
import { DocDemoLinks } from "@/components/doc-demo-links";
import { HouseAd } from "@/components/house-ad";
import { DocsPager } from "@/components/pager";
import { DashboardTableOfContents } from "@/components/toc";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DocSource } from "../../../lib/doc-source";
import { MdxContent } from "../../../lib/mdx-run";
import { EditOnGitHub, PageLinks } from "../../../lib/page-extras";
import { fetchStaticData, readsStaticData } from "../../../lib/static-data";
import { loadStoryLoaders, preloadDocStory } from "../../../lib/story-preload";
import { type DocPageData, getDocPage } from "../../../server/docs";

export const Route = createFileRoute("/_main/docs/$")({
  loader: async ({ params }) => {
    const slug = params._splat ?? "";
    // In the browser, the demo's code loads alongside the page data instead of after it.
    // The loader map stays out of the entry bundle: it loads with the first component page.
    const story = typeof window === "undefined" ? undefined : preloadDocStory(slug);
    const page = readsStaticData
      ? await fetchStaticData<DocPageData>("docs", slug)
      : await getDocPage({ data: slug });
    await story;
    return page;
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.head.meta ?? [],
    links: loaderData?.head.links ?? [],
    scripts: (loaderData?.head.jsonLd ?? []).map((graph) => ({
      type: "application/ld+json",
      children: JSON.stringify(graph),
    })),
  }),
  component: DocPage,
});

function DocPage() {
  const page = Route.useLoaderData();
  // The demo map is already in on a component page; holding it lets the next click start the
  // next demo's code in the same task as its data.
  useEffect(() => {
    loadStoryLoaders().catch(() => {});
  }, []);
  const { meta } = page;

  if (page.kind === "component") {
    const { workbench } = page;
    return (
      <div className="docs-shell">
        <ComponentWorkbench
          title={meta.title}
          description={meta.description}
          story={workbench.story}
          previewSize={workbench.previewSize}
          stageSupport={workbench.stageSupport}
          sourceId={meta.slugAsParams}
          sourceCode={workbench.sourceCode ?? undefined}
          sourceFiles={workbench.sourceFiles ?? undefined}
          dependencies={workbench.dependencies ?? undefined}
          markdownHref={`/docs/${meta.slugAsParams}.md`}
          demos={<DocDemoLinks docSlug={meta.slugAsParams} className="workbench-demos pt-0" />}
          guide={<MdxContent mdx={page.guide} />}
          source={page.hasSource ? <DocSource slug={meta.slugAsParams} /> : undefined}
          pro={meta.pro}
        />
      </div>
    );
  }

  const hasToc = Boolean(page.toc?.items?.length);
  return (
    <div className="docs-shell">
      <main
        id="main-content"
        className={cn(
          "relative px-(--page-inset) pb-6 pt-4 @5xl/page:grid @5xl/page:grid-cols-[minmax(0,760px)_180px] @5xl/page:gap-12 @5xl/page:pb-8",
          { "@5xl/page:grid-cols-[minmax(0,760px)]": !hasToc },
        )}
      >
        <div className="docs-content w-full min-w-0 max-w-[760px]">
          <header className="workbench-header">
            <div className="space-y-2">
              <h1 className="scroll-m-20 text-4xl font-bold tracking-tight">{meta.title}</h1>
              {meta.description && (
                <p className="w-full text-balance text-muted-foreground">{meta.description}</p>
              )}
              {meta.labels.length ? (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  {meta.labels.map((label) => (
                    <span
                      key={label}
                      className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}
                    >
                      {label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
            {/* The sponsor sits beside the title, so it shows without scrolling. */}
            <div className="workbench-sponsor">
              <CarbonAds
                placement="docs"
                format="classic"
                fallback={<HouseAd source="docs_house_ad" />}
              />
            </div>
          </header>
          <PageLinks links={meta.links} />
          <DocDemoLinks docSlug={meta.slugAsParams} />
          <div className="pb-12">
            <MdxContent mdx={page.body} />
            <EditOnGitHub filePath={meta.filePath} />
          </div>
          <DocsPager doc={{ slug: meta.slug } as never} />
        </div>
        {hasToc && page.toc ? (
          <div className="hidden text-sm @5xl/page:block">
            <div className="sticky top-16 -mt-10 pt-4">
              <DashboardTableOfContents toc={page.toc} />
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
