import { compile } from "@mdx-js/mdx";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { staticFunctionMiddleware } from "@tanstack/start-static-server-functions";
import { VFile } from "vfile";
import { collectComponentFiles, extractExamplePackages } from "@/lib/component-files.mjs";
import { getComponentLibrary } from "@/lib/component-library";
import { getPreviewSize, getStageSupport } from "@/lib/component-preview-layout";
import { mdxOptions, stripImports } from "@/lib/mdx/options";
import { getPreviewScenes } from "@/lib/preview-scenes";
import { getPublishedDoc, isCategoryIndexDoc, type PublishedDoc } from "@/lib/published-docs";
import { getTableOfContents } from "@/lib/toc";

async function compileMdx(source: string, path: string) {
  const { strippedCode, imports } = stripImports(source);
  const file = await compile(new VFile({ value: strippedCode, path }), {
    ...mdxOptions,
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

/** Everything one docs page renders, written at build time as a static JSON file. */
export const getDocPage = createServerFn({ method: "GET" })
  .middleware([staticFunctionMiddleware])
  .validator((slug: string) => slug)
  .handler(async ({ data: slug }) => {
    const doc = getPublishedDoc(slug);
    if (!doc || isCategoryIndexDoc(doc)) throw notFound();
    const path = `content/${doc.path}.mdx`;
    const meta = {
      title: doc.title,
      description: doc.description,
      slug: doc.slug,
      slugAsParams: doc.slugAsParams,
      seoTitle: doc.seoTitle ?? null,
      labels: doc.labels ?? [],
      links: doc.links ?? null,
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
        guide: await compileMdx(guide, path),
        source: source ? await compileMdx(source.markdown, path) : null,
      };
    }

    const toc = await getTableOfContents(doc.body);
    return {
      kind: "doc" as const,
      meta,
      toc: doc.toc ? toc : null,
      body: await compileMdx(doc.body, path),
    };
  });
