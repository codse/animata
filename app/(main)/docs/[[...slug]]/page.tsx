import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ChevronRightIcon, ExternalLinkIcon } from "@radix-ui/react-icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import NavMenu from "@/app/(main)/docs/[[...slug]]/nav-menu";
import CarbonAds from "@/components/ads";
import { ComponentGallery } from "@/components/component-gallery";
import { ComponentWorkbench } from "@/components/component-workbench";
import { DocDemoLinks } from "@/components/doc-demo-links";
import { DocJsonLd } from "@/components/doc-json-ld";
import { Mdx } from "@/components/mdx-components";
import { DocsPager } from "@/components/pager";
import { DashboardTableOfContents } from "@/components/toc";
import { badgeVariants } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { siteConfig } from "@/config/site";
import { getComponentCategories } from "@/lib/component-categories";
import { getComponentLibrary } from "@/lib/component-library";
import { getPreviewSize, getStageSupport } from "@/lib/component-preview-layout";
import {
  getCollectionHref,
  getLibraryCollections,
  legacyCategoryViews,
} from "@/lib/component-taxonomy";
import { buildDocMetadata } from "@/lib/metadata";
import ogManifest from "@/lib/og-manifest.json";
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
  return getPublishedDoc(slug);
}

function getMdxFilePath(doc: PublishedDoc) {
  if (isCategoryIndexDoc(doc)) {
    return `content/docs/${doc.slugAsParams}/index.mdx`;
  }

  return `content/${doc.path}.mdx`;
}

export async function generateMetadata({ params }: DocPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const doc = await getDocFromParams(resolvedParams);

  if (!doc) {
    return {};
  }

  // Per-component OG screenshot (uploaded to R2 by scripts/build-og-images.mjs); falls back to
  // the site-wide image for slugs without one (and for local builds where the manifest is empty).
  const ogImage =
    (ogManifest as Record<string, { url: string }>)[doc.slug]?.url ?? siteConfig.ogImage;

  return buildDocMetadata(doc, ogImage);
}

export async function generateStaticParams() {
  return getPublishedDocs().map((doc) => ({
    slug: doc.slugAsParams.split("/"),
  }));
}

export default async function DocPage({ params }: DocPageProps) {
  const resolvedParams = await params;
  const doc = await getDocFromParams(resolvedParams);

  if (!doc) {
    notFound();
  }

  const category = isCategoryIndexDoc(doc)
    ? getComponentCategories().find((item) => item.slug === doc.slugAsParams)
    : undefined;
  if (category) {
    return (
      <Suspense>
        <ComponentGallery
          items={getComponentLibrary()}
          collections={getLibraryCollections(getComponentLibrary())}
          collectionPage={legacyCategoryViews[category.slug]}
        />
      </Suspense>
    );
  }

  const library = getComponentLibrary();
  const componentIndex = library.findIndex((item) => item.href === doc.slug);
  const component = library[componentIndex];
  if (component?.story) {
    // Back and Next walk the categories in sidebar order and cross into the next category at either
    // end; the scrubber shows the current category.
    const ordered = getComponentCategories().flatMap((category) =>
      library.filter((item) => item.category === category.slug),
    );
    const orderedIndex = ordered.findIndex((item) => item.href === component.href);
    const pick = (item?: (typeof library)[number]) =>
      item ? { title: item.title, href: item.href } : undefined;
    let sourceCode: string | undefined;
    try {
      sourceCode = await readFile(
        join(process.cwd(), "animata", `${doc.slugAsParams}.tsx`),
        "utf8",
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const guide = doc.body
      .replace(/<ComponentPreview\b[^>]*\/>/, "")
      .replace(/<PreviewContainer>\s*<Modal\s*\/>\s*<\/PreviewContainer>/, "")
      .replace(/^## Installation\s*$/m, "");
    const filename = `${doc.slugAsParams.split("/").pop()}.tsx`;
    return (
      <>
        <DocJsonLd doc={doc} />
        <ComponentWorkbench
          key={doc.slug}
          title={doc.title}
          description={doc.description}
          story={component.story}
          previewSize={getPreviewSize(component)}
          stageSupport={getStageSupport(component)}
          sourceId={doc.slugAsParams}
          collection={{ title: component.group, href: getCollectionHref(component.collection) }}
          category={component.categoryTitle}
          categoryHref={getCollectionHref(component.collection, component.section)}
          sourceCode={sourceCode}
          pager={{
            previous: pick(ordered[orderedIndex - 1]),
            next: pick(ordered[orderedIndex + 1]),
            items: ordered
              .filter((item) => item.category === component.category)
              .map((item) => ({ title: item.title, href: item.href })),
            currentHref: component.href,
          }}
          markdownHref={`/docs/${doc.slugAsParams}.md`}
          guide={
            <>
              <DocDemoLinks docSlug={doc.slugAsParams} />
              <Mdx code={guide} filePath={getMdxFilePath(doc)} />
              <div className="[&:not(:has(#carbonads))]:hidden">
                <CarbonAds />
              </div>
            </>
          }
          source={
            sourceCode ? (
              <Mdx
                code={`\`\`\`\`tsx label="${filename}"\n${sourceCode}\n\`\`\`\``}
                filePath={getMdxFilePath(doc)}
              />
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
          "relative mx-auto max-w-[1440px] px-4 pb-6 pt-6 sm:px-7 lg:grid lg:grid-cols-[minmax(0,1fr)_180px] lg:gap-8 lg:pb-8",
          {
            "lg:grid-cols-[1fr]": !hasToc,
          },
        )}
      >
        <div className="docs-content mx-auto w-full min-w-0">
          <div className="mb-4 flex h-8 items-center space-x-1 text-sm text-muted-foreground">
            <div className="overflow-hidden text-ellipsis whitespace-nowrap">Docs</div>
            <ChevronRightIcon className="h-4 w-4" />
            <NavMenu title={doc.title} />
          </div>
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
            {/* The ad slot sits after the content and takes no space until an ad loads. */}
            <div className="relative w-fit overflow-y-hidden [&:not(:has(#carbonads))]:hidden">
              <CarbonAds />
            </div>

            <div className="my-3 text-right">
              <Link
                href={`https://github.com/codse/animata/edit/main/${getMdxFilePath(doc)}`}
                target="_blank"
                rel="noreferrer"
                className="text-sm text-secondary-foreground underline"
              >
                Edit this page on GitHub
              </Link>
            </div>
          </div>
          <DocsPager doc={doc} />
        </div>
        {hasToc && (
          <div className="hidden text-sm lg:block">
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
