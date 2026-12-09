import { createFileRoute } from "@tanstack/react-router";
import { DocsPager } from "@/components/pager";
import { DashboardTableOfContents } from "@/components/toc";
import { badgeVariants } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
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
    <main className="relative pt-4 pb-6 lg:grid lg:grid-cols-[1fr_200px] lg:gap-10 lg:pb-8">
      <div className="mx-auto w-full min-w-0">
        <div className="space-y-2">
          <h1 className="scroll-m-20 text-4xl font-bold tracking-tight">{meta.title}</h1>
          {meta.description && (
            <p className="text-lg text-balance text-muted-foreground">{meta.description}</p>
          )}
          <div
            className={cn("flex items-center space-x-2 text-sm text-muted-foreground", {
              invisible: !meta.labels.length,
            })}
          >
            {meta.labels.map((label) => (
              <span key={label} className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}>
                {label}
              </span>
            ))}
          </div>
        </div>
        <PageLinks links={meta.links} />
        <div className="pb-12">
          <MdxContent mdx={body} />
          <EditOnGitHub filePath={`content/blog/${meta.slugAsParams}.mdx`} />
        </div>
        <DocsPager doc={{ slug: meta.slug } as never} nav={blogSidebarNav} />
      </div>
      {toc ? (
        <div className="hidden text-sm lg:block">
          <div className="sticky top-[6.25rem] -mt-10 pt-4">
            <ScrollArea className="pb-10">
              <div className="sticky top-[6.25rem] -mt-10 h-[calc(100vh-6.25rem)] py-12">
                <DashboardTableOfContents toc={toc} />
              </div>
            </ScrollArea>
          </div>
        </div>
      ) : null}
    </main>
  );
}
