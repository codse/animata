import { existsSync } from "node:fs";
import { join } from "node:path";
import { compile } from "@mdx-js/mdx";
import { notFound } from "@tanstack/react-router";
import { VFile } from "vfile";
import { collectComponentFiles, extractExamplePackages } from "@/lib/component-files.mjs";
import { getComponentLibrary } from "@/lib/component-library";
import { getPreviewSize, getStageSupport } from "@/lib/component-preview-layout";
import { mdxOptions, remarkRejectFileImports, stripImports } from "@/lib/mdx/options";
import { buildDocDescription, buildDocJsonLd, buildDocMetadata, ogImageFor } from "@/lib/metadata";
import { getPreviewScenes } from "@/lib/preview-scenes";
import { getPublishedDoc, isCategoryIndexDoc, type PublishedDoc } from "@/lib/published-docs";
import { getTableOfContents } from "@/lib/toc";
import { metadataToHead } from "../lib/metadata-to-head";

export async function compileMdx(source: string, path: string, { pro = false } = {}) {
  // A Pro component installs from the gated registry, so its page never shows the public line.
  const page = pro ? source.replaceAll("<RegistryInstall", "<ProInstall") : source;
  const { strippedCode, imports } = stripImports(page);
  const file = await compile(new VFile({ value: strippedCode, path }), {
    ...mdxOptions,
    // A Pro page must never pull a file into its HTML; check before code import runs.
    // Every page: never import a mounted Pro file. Pro pages: never import any file.
    remarkPlugins: [remarkRejectFileImports({ all: pro }), ...(mdxOptions.remarkPlugins ?? [])],
    outputFormat: "function-body",
    development: false,
  });
  return { code: String(file), imports };
}

function fence(content: string) {
  const longest = Math.max(0, ...(content.match(/`+/g) ?? []).map((run) => run.length));
  return "`".repeat(Math.max(4, longest + 1));
}

function getComponentSource(doc: PublishedDoc) {
  // A Pro component's source is only served by the gated registry, never in the site's data.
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

/** Everything one docs page renders. Runs at build time only. */
export async function loadDocPage(slug: string) {
  const doc = getPublishedDoc(slug);
  if (!doc || isCategoryIndexDoc(doc)) throw notFound();
  const path = `content/${doc.path}.mdx`;
  // Same tags as the Next build: title, description, canonical, social cards, the Markdown copy.
  const metadata = buildDocMetadata(doc, ogImageFor(doc.slug));
  const markdownPath = `${doc.slug}.md`;
  if (existsSync(join(process.cwd(), "public", markdownPath)))
    metadata.alternates = { ...metadata.alternates, types: { "text/markdown": markdownPath } };
  const jsonLd = buildDocJsonLd(doc, buildDocDescription(doc));
  const head = { ...metadataToHead(metadata), jsonLd: Array.isArray(jsonLd) ? jsonLd : [jsonLd] };
  const meta = {
    title: doc.title,
    description: doc.description,
    slug: doc.slug,
    slugAsParams: doc.slugAsParams,
    seoTitle: doc.seoTitle ?? null,
    labels: doc.labels ?? [],
    links: doc.links ?? null,
    filePath: path,
    pro: doc.pro,
  };

  const component = getComponentLibrary().find((item) => item.href === doc.slug);
  if (component?.story) {
    const guide = doc.body
      .replace(/<ComponentPreview\b[^>]*\/>/, "")
      .replace(/<PreviewContainer>\s*<Modal\s*\/>\s*<\/PreviewContainer>/, "");
    const source = getComponentSource(doc);
    return {
      kind: "component" as const,
      meta,
      head,
      workbench: {
        story: component.story,
        previewSize: getPreviewSize(component),
        stageSupport: {
          ...getStageSupport(component),
          responsive: doc.responsive,
          fill: doc.stage === "fill",
          scenes: getPreviewScenes(component.category, doc.previews),
        },
        sourceCode: source?.mainSource ?? null,
        sourceFiles: source?.files ?? null,
        dependencies: source?.dependencies ?? null,
      },
      guide: await compileMdx(guide, path, { pro: doc.pro }),
      source: source ? await compileMdx(source.markdown, path) : null,
    };
  }

  const toc = await getTableOfContents(doc.body);
  return {
    kind: "doc" as const,
    meta,
    head,
    toc: doc.toc ? toc : null,
    body: await compileMdx(doc.body, path, { pro: doc.pro }),
  };
}
