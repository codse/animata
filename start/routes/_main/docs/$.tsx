import { createFileRoute } from "@tanstack/react-router";
import { ComponentWorkbench } from "@/components/component-workbench";
import { DocDemoLinks } from "@/components/doc-demo-links";
import { DocsPager } from "@/components/pager";
import { DashboardTableOfContents } from "@/components/toc";
import { cn } from "@/lib/utils";
import docsCss from "@/styles/docs.css?url";
import mdxCss from "@/styles/mdx.css?url";
import { MdxContent } from "../../../lib/mdx-run";
import { getDocPage } from "../../../server/docs";

export const Route = createFileRoute("/_main/docs/$")({
  loader: ({ params }) => getDocPage({ data: params._splat ?? "" }),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.meta.seoTitle ?? loaderData.meta.title} | Animata` },
          { name: "description", content: loaderData.meta.description },
        ]
      : [],
    links: [
      { rel: "stylesheet", href: docsCss },
      { rel: "stylesheet", href: mdxCss },
    ],
  }),
  component: DocPage,
});

function DocPage() {
  const page = Route.useLoaderData();
  const { meta } = page;

  if (page.kind === "component") {
    const { workbench } = page;
    return (
      <div className="docs-shell">
        <ComponentWorkbench
          key={meta.slug}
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
          source={page.source ? <MdxContent mdx={page.source} /> : undefined}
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
            </div>
          </header>
          <DocDemoLinks docSlug={meta.slugAsParams} />
          <div className="pb-12">
            <MdxContent mdx={page.body} />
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
