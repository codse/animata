import { createFileRoute } from "@tanstack/react-router";
import { DocsPager } from "@/components/pager";
import { DashboardTableOfContents } from "@/components/toc";
import { badgeVariants } from "@/components/ui/badge";
import { blogSidebarNav } from "@/config/blog";
import { cn } from "@/lib/utils";
import { MdxContent } from "../../../lib/mdx-run";
import { EditOnGitHub, PageLinks } from "../../../lib/page-extras";
import { fetchStaticData, readsStaticData } from "../../../lib/static-data";
import { type BlogPageData, getBlogPage } from "../../../server/blog";

export const Route = createFileRoute("/_main/blog/$")({
  loader: ({ params }) => {
    const slug = params._splat ?? "";
    return readsStaticData
      ? fetchStaticData<BlogPageData>("blog", slug)
      : getBlogPage({ data: slug });
  },
  head: ({ loaderData }) => ({
    meta: loaderData?.head.meta ?? [],
    links: loaderData?.head.links ?? [],
    scripts: (loaderData?.head.jsonLd ?? []).map((graph) => ({
      type: "application/ld+json",
      children: JSON.stringify(graph),
    })),
  }),
  component: BlogPage,
});

function BlogPage() {
  const { meta, toc, body } = Route.useLoaderData();
  return (
    <main className="relative min-w-0 gap-10 @5xl/page:grid @5xl/page:grid-cols-[minmax(0,1fr)_180px]">
      <div className="w-full min-w-0">
        <div className="space-y-2">
          <h1 className="scroll-m-20 text-4xl font-bold tracking-tight">{meta.title}</h1>
          {meta.description && (
            <p className="text-lg text-balance text-muted-foreground">{meta.description}</p>
          )}
          {meta.labels.length ? (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              {meta.labels.map((label) => (
                <span key={label} className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}>
                  {label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <PageLinks links={meta.links} />
        <div className="pb-12">
          <MdxContent mdx={body} />
          <EditOnGitHub filePath={`content/blog/${meta.slugAsParams}.mdx`} />
        </div>
        <DocsPager doc={{ slug: meta.slug } as never} nav={blogSidebarNav} />
      </div>
      {toc ? (
        <div className="hidden text-sm @5xl/page:block" data-blog-toc>
          <div className="sticky top-16 max-h-[calc(100svh-5rem)] overflow-y-auto">
            <DashboardTableOfContents toc={toc} />
          </div>
        </div>
      ) : null}
    </main>
  );
}
