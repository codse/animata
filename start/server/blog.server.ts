import { notFound } from "@tanstack/react-router";
import { blogs } from "#site/content";
import { buildBlogDescription, buildBlogJsonLd, buildBlogMetadata } from "@/lib/metadata";
import { getTableOfContents } from "@/lib/toc";
import { metadataToHead } from "../lib/metadata-to-head";
import { compileMdx } from "./docs.server";

export async function loadBlogPage(slug: string) {
  const blog = blogs.find((item) => item.slugAsParams === slug);
  if (!blog) throw notFound();
  const toc = await getTableOfContents(blog.body);
  return {
    meta: {
      title: blog.title,
      description: blog.description,
      slug: blog.slug,
      slugAsParams: blog.slugAsParams,
      labels: blog.labels ?? [],
      links: blog.links ?? null,
    },
    head: {
      ...metadataToHead(buildBlogMetadata(blog)),
      jsonLd: buildBlogJsonLd(blog, buildBlogDescription(blog)),
    },
    toc: blog.toc ? toc : null,
    body: await compileMdx(blog.body, `content/${blog.path}.mdx`),
  };
}
