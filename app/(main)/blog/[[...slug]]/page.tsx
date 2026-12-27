import { ExternalLinkIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { blogs as allBlogs } from "#site/content";
import { BlogJsonLd } from "@/components/blog-json-ld";
import { Mdx } from "@/components/mdx-components";
import { DocsPager } from "@/components/pager";
import { DashboardTableOfContents } from "@/components/toc";
import { badgeVariants } from "@/components/ui/badge";
import { blogSidebarNav } from "@/config/blog";
import { siteConfig } from "@/config/site";
import { buildBlogMetadata } from "@/lib/metadata";
import { getTableOfContents } from "@/lib/toc";
import { cn } from "@/lib/utils";

import "@/styles/mdx.css";

interface BlogPageProps {
  params: Promise<{
    slug: string[];
  }>;
}

async function getBlogFromParams(params: { slug: string[] }) {
  const slug = params.slug?.join("/") || "";
  const blog = allBlogs.find((doc) => doc.slugAsParams === slug);

  if (!blog) {
    return null;
  }

  return blog;
}

export async function generateMetadata({ params }: BlogPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const blog = await getBlogFromParams(resolvedParams);

  if (!blog) {
    return {};
  }

  return buildBlogMetadata(blog);
}

export async function generateStaticParams() {
  return allBlogs.map((blog) => ({
    slug: blog.slugAsParams.split("/"),
  }));
}

export default async function BlogPage({ params }: BlogPageProps) {
  const resolvedParams = await params;
  const blog = await getBlogFromParams(resolvedParams);

  if (!blog) {
    notFound();
  }

  const toc = await getTableOfContents(blog.body);

  return (
    <main className="relative min-w-0 gap-10 @5xl/page:grid @5xl/page:grid-cols-[minmax(0,1fr)_180px]">
      <BlogJsonLd blog={blog} />
      <div className="w-full min-w-0">
        <div className="space-y-2">
          <h1 className={cn("scroll-m-20 text-4xl font-bold tracking-tight")}>{blog.title}</h1>
          {blog.description && (
            <p className="text-lg text-balance text-muted-foreground">{blog.description}</p>
          )}
          {blog.labels?.length ? (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              {blog.labels?.map((label) => {
                return (
                  <span
                    key={label}
                    className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          ) : null}
        </div>
        {blog.links ? (
          <div className="flex items-center space-x-2 pt-4">
            {blog.links?.doc && (
              <Link
                href={blog.links.doc}
                target="_blank"
                rel="noreferrer"
                className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}
              >
                Docs
                <ExternalLinkIcon className="h-3 w-3" />
              </Link>
            )}
            {blog.links?.api && (
              <Link
                href={blog.links.api}
                target="_blank"
                rel="noreferrer"
                className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}
              >
                API Reference
                <ExternalLinkIcon className="h-3 w-3" />
              </Link>
            )}
          </div>
        ) : null}
        <div className="pb-12">
          <Mdx code={blog.body} filePath={`content/${blog.path}.mdx`} />

          {siteConfig.repo ? (
            <div className="my-3 text-right">
              <Link
                href={`${siteConfig.repo.url}/edit/${siteConfig.repo.branch}/content/blog/${blog.slugAsParams}.mdx`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-secondary-foreground underline"
              >
                Edit this page on GitHub
              </Link>
            </div>
          ) : null}
        </div>
        <DocsPager doc={blog} nav={blogSidebarNav} />
      </div>
      {blog.toc && (
        <div className="hidden text-sm @5xl/page:block" data-blog-toc>
          <div className="sticky top-16 max-h-[calc(100svh-5rem)] overflow-y-auto">
            <DashboardTableOfContents toc={toc} />
          </div>
        </div>
      )}
    </main>
  );
}
