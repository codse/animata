import { existsSync } from "node:fs";
import { join } from "node:path";
import { ExternalLinkIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CarbonAds from "@/components/ads";
import { ComponentWorkbench } from "@/components/component-workbench";
import { DocDemoLinks } from "@/components/doc-demo-links";
import { DocJsonLd } from "@/components/doc-json-ld";
import { HouseAd } from "@/components/house-ad";
import { Mdx } from "@/components/mdx-components";
import { DocsPager } from "@/components/pager";
import { DashboardTableOfContents } from "@/components/toc";
import { badgeVariants } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { siteConfig } from "@/config/site";
import { collectComponentFiles, extractExamplePackages } from "@/lib/component-files.mjs";
import { getComponentLibrary } from "@/lib/component-library";
import { getPreviewSize, getStageSupport } from "@/lib/component-preview-layout";
import { buildDocMetadata, ogImageFor } from "@/lib/metadata";
import { getPreviewScenes } from "@/lib/preview-scenes";
import {
  getPublishedDoc,
  getPublishedDocs,
  isCategoryIndexDoc,
  type PublishedDoc,
} from "@/lib/published-docs";
import { getTableOfContents } from "@/lib/toc";
import { cn } from "@/lib/utils";

import "@/styles/mdx.css";
interface DocPageProps {
  params: Promise<{
    slug: string[];
  }>;
}

async function getDocFromParams(params: { slug: string[] }) {
  const slug = params.slug?.join("/") || "";
  const doc = getPublishedDoc(slug);
  // Categories browse at /:group/:category; their old /docs pages redirect there.
  return doc && !isCategoryIndexDoc(doc) ? doc : null;
}

function getMdxFilePath(doc: PublishedDoc) {
  return `content/${doc.path}.mdx`;
}

/** A fence longer than any run of backticks in the file, so the code can't close it early. */
function fence(content: string) {
  const longest = Math.max(0, ...(content.match(/`+/g) ?? []).map((run) => run.length));
  return "`".repeat(Math.max(4, longest + 1));
}

/**
 * Every file the component installs, main file first, at the path it goes to in a project and
 * as the CLI writes it. The registry, the manual steps and the Markdown copy use the same list.
 */
function getComponentSource(doc: PublishedDoc) {
  // Pro source installs only from the token-gated registry, never from page data.
  if (doc.pro) return undefined;
  const [category, name] = doc.slugAsParams.split("/");
  if (!category || !name) return undefined;
  const collected = collectComponentFiles({ root: process.cwd(), category, name });
  if ("error" in collected) return undefined;
  const files = collected.files.map(({ target, installContent }) => ({
    path: target,
    content: installContent,
  }));
  const components = [...collected.componentDependencies].flatMap((slug) => {
    const dependency = getPublishedDoc(slug);
    return dependency ? [{ title: dependency.title, href: `/docs/${slug}` }] : [];
  });
  const markdown = files
    .map(({ path, content }) => {
      const marks = fence(content);
      const language = path.split(".").pop();
      return `${marks}${language} label="${path}"\n${content.trimEnd()}\n${marks}`;
    })
    .join("\n\n");
  return {
    files,
    mainSource: files[0].content,
    dependencies: {
      packages: [
        ...new Set([...collected.packageDependencies, ...extractExamplePackages(doc.body)]),
      ],
      components,
      ui: [...collected.uiDependencies],
      utils: collected.usesUtils,
    },
    markdown,
  };
}

export async function generateMetadata({ params }: DocPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const doc = await getDocFromParams(resolvedParams);

  if (!doc) {
    return {};
  }

  // Per-component OG screenshot (uploaded to R2 by scripts/build-og-images.mjs); falls back to
  // the site-wide image for slugs without one (and for local builds where the manifest is empty).
  const ogImage = ogImageFor(doc.slug);

  const metadata = buildDocMetadata(doc, ogImage);
  // Point readers and AI tools at the plain-markdown copy written by scripts/build-docs-markdown.js.
  const markdownPath = `${doc.slug}.md`;
  if (existsSync(join(process.cwd(), "public", markdownPath))) {
    metadata.alternates = { ...metadata.alternates, types: { "text/markdown": markdownPath } };
  }
  return metadata;
}

export async function generateStaticParams() {
  return getPublishedDocs()
    .filter((doc) => !isCategoryIndexDoc(doc))
    .map((doc) => ({
      slug: doc.slugAsParams.split("/"),
    }));
}

export default async function DocPage({ params }: DocPageProps) {
  const resolvedParams = await params;
  const doc = await getDocFromParams(resolvedParams);

  if (!doc) {
    notFound();
  }

  const library = getComponentLibrary();
  const componentIndex = library.findIndex((item) => item.href === doc.slug);
  const component = library[componentIndex];
  if (component?.story) {
    const guide = doc.body
      .replace(/<ComponentPreview\b[^>]*\/>/, "")
      .replace(/<PreviewContainer>\s*<Modal\s*\/>\s*<\/PreviewContainer>/, "");
    const componentSource = getComponentSource(doc);
    return (
      <>
        <DocJsonLd doc={doc} />
        <ComponentWorkbench
          title={doc.title}
          description={doc.description}
          story={component.story}
          previewSize={getPreviewSize(component)}
          stageSupport={{
            ...getStageSupport(component),
            responsive: doc.responsive,
            fill: doc.stage === "fill",
            scenes: getPreviewScenes(component.category, doc.previews),
          }}
          sourceId={doc.slugAsParams}
          pro={doc.pro}
          sourceCode={componentSource?.mainSource}
          sourceFiles={componentSource?.files}
          dependencies={componentSource?.dependencies}
          markdownHref={`/docs/${doc.slugAsParams}.md`}
          demos={<DocDemoLinks docSlug={doc.slugAsParams} className="workbench-demos pt-0" />}
          guide={<Mdx code={guide} filePath={getMdxFilePath(doc)} />}
          source={
            componentSource ? (
              <Mdx code={componentSource.markdown} filePath={getMdxFilePath(doc)} />
            ) : undefined
          }
        />
      </>
    );
  }

  const toc = await getTableOfContents(doc.body);
  const hasToc = doc.toc && toc?.items?.length;

  return (
    <>
      <DocJsonLd doc={doc} />
      <main
        id="main-content"
        className={cn(
          "relative px-(--page-inset) pb-6 pt-4 @5xl/page:grid @5xl/page:grid-cols-[minmax(0,760px)_180px] @5xl/page:gap-12 @5xl/page:pb-8",
          {
            "@5xl/page:grid-cols-[minmax(0,760px)]": !hasToc,
          },
        )}
      >
        <div className="docs-content w-full min-w-0 max-w-[760px]">
          {/* The sponsor sits beside the title, so it shows without scrolling. */}
          <header className="workbench-header">
            <div className="space-y-2">
              <h1 className={cn("scroll-m-20 text-4xl font-bold tracking-tight")}>{doc.title}</h1>
              {doc.description && (
                <p className="w-full text-balance text-muted-foreground">{doc.description}</p>
              )}
              {doc.labels?.length ? (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  {doc.labels.map((label) => (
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
            <div className="workbench-sponsor">
              <CarbonAds
                placement="docs"
                format="classic"
                fallback={<HouseAd source="docs_house_ad" />}
              />
            </div>
          </header>
          {doc.links ? (
            <div className="flex items-center space-x-2 pt-4">
              {doc.links?.doc && (
                <Link
                  href={doc.links.doc}
                  target="_blank"
                  rel="noreferrer"
                  className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}
                >
                  Docs
                  <ExternalLinkIcon className="h-3 w-3" />
                </Link>
              )}
              {doc.links?.api && (
                <Link
                  href={doc.links.api}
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
          <DocDemoLinks docSlug={doc.slugAsParams} />
          <div className="pb-12">
            <Mdx code={doc.body} filePath={getMdxFilePath(doc)} />
            {siteConfig.repo ? (
              <div className="my-3 text-right">
                <Link
                  href={`${siteConfig.repo.url}/edit/${siteConfig.repo.branch}/${getMdxFilePath(doc)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-secondary-foreground underline"
                >
                  Edit this page on GitHub
                </Link>
              </div>
            ) : null}
          </div>
          <DocsPager doc={doc} />
        </div>
        {hasToc && (
          <div className="hidden text-sm @5xl/page:block">
            <div className="sticky top-[6.25rem] -mt-10 pt-4">
              <ScrollArea className="pb-10">
                <div className="sticky top-[6.25rem] -mt-10 h-[calc(100vh-6.25rem)] py-12">
                  <DashboardTableOfContents toc={toc} />
                </div>
              </ScrollArea>
            </div>
          </div>
        )}
      </main>
    </>
  );
}
