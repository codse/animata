import type { CompileOptions } from "@mdx-js/mdx";
import { toHtml } from "hast-util-to-html";
import Link from "next/link";
import { MDXRemote } from "next-mdx-remote/rsc";
import type React from "react";
import { Children, type ComponentProps, type HTMLAttributes, isValidElement } from "react";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode, {
  type LineElement,
  type Options as PrettyCodeOptions,
} from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import { codeImport } from "remark-code-import";
import remarkGfm from "remark-gfm";
import { createCssVariablesTheme } from "shiki";
import type { NpmCommands, TouchCommands, UnistNode, UnistTree } from "types/unist";
import { visit } from "unist-util-visit";
import { VFile } from "vfile";
import { Callout } from "@/components/callout";
import { CategoryIndex } from "@/components/category-index";
import { CategoryIndexGrid, CategoryIndexLink } from "@/components/category-index-grid";
import { CodeBlockWrapper } from "@/components/code-block-wrapper";
import { CodeTabs, CodeWindow } from "@/components/code-window";
import { ComponentExample } from "@/components/component-example";
import { ComponentFiles } from "@/components/component-files";
import ComponentListItem from "@/components/component-list-item";
import { ComponentPreview, SingleComponentPreview } from "@/components/component-preview";
import { ComponentSource } from "@/components/component-source";
import { CopyButton, CopyNpmCommandButton, CopyTouchCommandButton } from "@/components/copy-button";
import { CopyProxy } from "@/components/copy-proxy";
import { AnimataRenderer } from "@/components/dynamic-animata";
import { FrameworkDocs } from "@/components/framework-docs";
import { InView } from "@/components/in-view";
import { InstallTabs } from "@/components/install-tabs";
import PreviewContainer from "@/components/preview-container";
import { PropsTable } from "@/components/props-table";
import { RegistryInstall } from "@/components/registry-install";
import { TextAnimatorListDemo } from "@/components/text-animator-list-demo";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Event } from "@/lib/events";
import {
  inlineCodeClassName,
  inlineCodePreResetClasses,
  isInlineCodeElement,
} from "@/lib/inline-code";
import { cn } from "@/lib/utils";
import { baseComponents } from "./mdx-base-components";

/** Add line-number gutters to fenced code blocks unless hideLineNumbers is in meta. */
type CodeElementNode = UnistNode & {
  type?: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: UnistNode[];
  data?: {
    meta?: string | { __raw?: string };
  };
};

const codeTheme = createCssVariablesTheme({
  name: "animata",
  variablePrefix: "--code-",
  variableDefaults: {},
  fontStyle: false,
}) as unknown as PrettyCodeOptions["theme"];

const SHELL_LANGUAGES = new Set(["bash", "sh", "shell", "zsh"]);

type MdastCode = { type: "code"; lang?: string | null; meta?: string | null };

/**
 * A block that imports a file (`file=<rootDir>/animata/text/roll-text.css`) is named after that
 * file and highlighted by its extension, whatever language the fence was written with.
 */
const remarkFileWindow = () => (tree: UnistTree) => {
  visit(tree, "code", (node: MdastCode) => {
    const file = node.meta?.match(/(?:^|\s)file=(\S+)/)?.[1];
    if (!file || /label="/.test(node.meta ?? "")) return;
    const path = file.replace(/^<rootDir>\//, "").replace(/#.*$/, "");
    const extension = path.split(".").pop();
    if (extension && /^(tsx|ts|jsx|js|css|json|mdx)$/.test(extension)) node.lang = extension;
    node.meta = `${node.meta} label="${path}"`;
  });
};

/** Label shown in a code window's bar. */
function codeWindowLabel(language?: string) {
  if (!language) return "Code";
  if (SHELL_LANGUAGES.has(language)) return "Terminal";
  return (
    { tsx: "TSX", jsx: "JSX", ts: "TypeScript", js: "JavaScript", css: "CSS", mdx: "MDX" }[
      language
    ] ?? language.toUpperCase()
  );
}

const rehypeEnableLineNumbers = () => (tree: UnistTree) => {
  visit(tree, (node: CodeElementNode) => {
    if (node.type !== "element" || node.tagName !== "code") return;

    const lang = node.properties?.["data-language"];
    if (typeof lang !== "string" || !lang) return;

    const meta = node.data?.meta;
    const rawMeta =
      typeof meta === "string" ? meta : typeof meta?.__raw === "string" ? meta.__raw : "";
    if (rawMeta.includes("hideLineNumbers")) return;
    if (SHELL_LANGUAGES.has(lang)) {
      node.properties ??= {};
      node.properties["data-prompt"] = "";
      return;
    }

    const lines = (node.children ?? []).filter(
      (child) =>
        child.type === "element" &&
        (child.properties?.["data-line"] !== undefined ||
          (Array.isArray(child.properties?.className) &&
            child.properties.className.includes("line"))),
    );

    if (lines.length === 0) return;

    node.properties ??= {};
    node.properties["data-line-numbers"] = "";
    node.properties["data-line-numbers-max-digits"] = String(lines.length).length;
  });
};

/**
 * Sends each highlighted code block's lines as one HTML string instead of a tree of token
 * elements. A page's data shrinks several times over, so navigating to it is faster.
 */
const rehypeCodeToHtml = () => (tree: UnistTree) => {
  visit(tree, (node: UnistNode, _index, parent?: UnistNode) => {
    if (node.type !== "element" || node.tagName !== "code" || parent?.tagName !== "pre") return;
    if (!node.properties?.["data-language"] || !node.children?.length) return;
    for (const line of node.children) shortenTokens(line);
    node.properties.__html__ = toHtml({ type: "root", children: node.children } as never);
    node.children = [];
  });
};

/** Token colors as short classes (styles/mdx.css), in place of a long inline style per token. */
const TOKEN_CLASSES: Record<string, string> = {
  "--code-token-keyword": "t-k",
  "--code-token-constant": "t-c",
  "--code-token-function": "t-f",
  "--code-token-punctuation": "t-p",
  "--code-token-string": "t-s",
  "--code-token-string-expression": "t-s",
  "--code-token-comment": "t-m",
  "--code-token-parameter": "t-a",
  "--code-token-link": "t-l",
};

function shortenTokens(line: UnistNode) {
  if (line.type !== "element" || !line.children) return;
  line.children = line.children.flatMap((token) => {
    const style = token.type === "element" ? token.properties?.style : undefined;
    if (typeof style !== "string") return [token];
    const color = style.match(/^color:\s*var\((--code-[a-z-]+)\);?$/)?.[1];
    // Code text is already the foreground color, so those tokens need no wrapper.
    if (color === "--code-foreground") return token.children ?? [];
    const className = color && TOKEN_CLASSES[color];
    if (!className || !token.properties) return [token];
    delete token.properties.style;
    token.properties.className = [className];
    return [token];
  });
}

const setupCodeSnippet = () => (tree: UnistTree) => {
  visit(tree, (node: UnistNode) => {
    if (node?.type === "element" && node?.tagName === "pre") {
      const [codeEl] = node.children ?? [];
      if (codeEl?.tagName !== "code") {
        return;
      }

      const meta = (codeEl as UnistNode & { data?: { meta?: string } }).data?.meta;
      if (meta) {
        const regex = /event="([^"]*)"/;
        const match = meta.match(regex);
        if (match) {
          (node as UnistNode & { __event__?: string }).__event__ = match[1];
          (codeEl as UnistNode & { data?: { meta?: string } }).data!.meta = meta.replace(regex, "");
        }

        const copyId = meta.match(/copyId="([^"]*)"/);
        if (copyId) {
          (node as UnistNode & { __copyId__?: string }).__copyId__ = copyId[1];
        }

        // `label="name.tsx"` names the code window, in place of the language.
        const label = meta.match(/label="([^"]*)"/);
        if (label) {
          (node as UnistNode & { __label__?: string }).__label__ = label[1];
        }
      }

      (node as UnistNode & { __rawString__?: string }).__rawString__ = codeEl.children?.[0]?.value;
    }
  });
};

const postProcess = () => (tree: UnistTree) => {
  visit(tree, "element", (node: UnistNode) => {
    const rawNode = node as UnistNode & {
      __rawString__?: string;
      __copyId__?: string;
      __label__?: string;
    };
    if (rawNode.__rawString__) {
      if (node.tagName !== "pre") {
        const [pre] = node.children ?? [];
        if (pre?.tagName !== "pre") {
          return;
        }
        if (!pre.properties) pre.properties = {};
        pre.properties.__copyId__ = rawNode.__copyId__;
        pre.properties.__rawString__ = rawNode.__rawString__;
        if (rawNode.__label__) pre.properties.__label__ = rawNode.__label__;
        Reflect.deleteProperty(rawNode, "__rawString__");
        Reflect.deleteProperty(rawNode, "__copyId__");
        Reflect.deleteProperty(rawNode, "__label__");

        const rawString = pre.properties.__rawString__ as string | undefined;

        if (rawString?.startsWith("mkdir")) {
          const trimmed = rawString.trim();
          pre.properties.__unix__ = trimmed;

          const touchMatch = trimmed.match(/^mkdir\s+-p\s+(.+?)\s+&&\s+touch\s+(.+)$/);
          if (touchMatch) {
            const dir = touchMatch[1].trim().replace(/^["']|["']$/g, "");
            const files = touchMatch[2].trim().split(/\s+/);
            pre.properties.__windows__ = [
              `mkdir "${dir}"`,
              ...files.map((file) => `type null > "${file}"`),
            ].join(" && ");
            return;
          }

          const path = trimmed.split(" ").pop();
          if (!path) {
            return;
          }

          const filename = path.split("/").pop() ?? "";
          const dir = path.replace(`/${filename}`, "");
          pre.properties.__windows__ = `mkdir "${dir}" && type null > ${path}`;
        }

        if (rawString?.startsWith("npm install")) {
          pre.properties.__npmCommand__ = rawString;
          pre.properties.__yarnCommand__ = rawString.replace("npm install", "yarn add");
          pre.properties.__pnpmCommand__ = rawString.replace("npm install", "pnpm add");
          pre.properties.__bunCommand__ = rawString.replace("npm install", "bun add");
        }
      }
    }
  });
};

/** The file a rendered code block was imported from, if any. */
function fileLabel(node: UnistNode | undefined) {
  if (node?.type !== "element" || node.tagName !== "figure") return undefined;
  const pre = node.children?.find((child) => child.tagName === "pre");
  const label = pre?.properties?.__label__;
  return typeof label === "string" && label.includes("/") ? label : undefined;
}

/**
 * Files imported back to back, such as a component and its stylesheet, share one window with a
 * tab per file instead of stacking as separate windows.
 */
const groupFileWindows = () => (tree: UnistTree) => {
  visit(tree, (parent: UnistNode) => {
    const children = parent.children;
    if (!children || parent.tagName === "codetabs") return;
    const next: UnistNode[] = [];
    let run: UnistNode[] = [];
    let gap: UnistNode[] = [];
    const flush = () => {
      if (run.length > 1) {
        // Files keep the order they were written in: the Source tab lists the component first,
        // in the same order as the install steps.
        next.push({
          type: "element",
          tagName: "codetabs",
          properties: { files: JSON.stringify(run.map(fileLabel)) },
          children: run,
        });
      } else {
        next.push(...run);
      }
      next.push(...gap);
      run = [];
      gap = [];
    };
    for (const child of children) {
      if (fileLabel(child)) {
        gap = [];
        run.push(child);
      } else if (run.length && child.type === "text" && !child.value?.trim()) {
        gap.push(child);
      } else {
        flush();
        next.push(child);
      }
    }
    flush();
    parent.children = next;
  });
};

function textOf(node: UnistNode): string {
  if (node.type === "text") return node.value ?? "";
  if (node.type === "element" && node.properties?.className?.toString().includes("anchor"))
    return "";
  return (node.children ?? []).map(textOf).join("");
}

function isHeading(node: UnistNode, text?: string) {
  if (node.type !== "element" || !/^h[1-3]$/.test(node.tagName ?? "")) return false;
  return text === undefined || (node.tagName === "h3" && textOf(node).trim() === text);
}

/**
 * The "### CLI" and "### Manual" sections of an install guide become two tabs, so a page shows
 * one way to install at a time. The Markdown copy keeps both sections.
 */
const groupInstallTabs = () => (tree: UnistTree) => {
  const children = (tree as UnistNode).children;
  if (!children) return;
  const cli = children.findIndex((node) => isHeading(node, "CLI"));
  const manual = children.findIndex((node, index) => index > cli && isHeading(node, "Manual"));
  if (cli === -1 || manual === -1) return;
  if (children.slice(cli + 1, manual).some((node) => isHeading(node))) return;
  let end = children.findIndex((node, index) => index > manual && isHeading(node));
  if (end === -1) end = children.length;
  const panel = (nodes: UnistNode[]): UnistNode => ({
    type: "element",
    tagName: "div",
    properties: {},
    children: nodes,
  });
  children.splice(cli, end - cli, {
    type: "element",
    tagName: "installtabs",
    properties: {},
    children: [panel(children.slice(cli + 1, manual)), panel(children.slice(manual + 1, end))],
  });
};

function Step({ className, ...props }: ComponentProps<"h3">) {
  return (
    <h3
      className={cn(
        "font-heading relative mt-8 scroll-m-20 text-xl font-semibold tracking-tight",
        className,
      )}
      {...props}
    />
  );
}

/**
 * MDX puts a `<Step>` line in a paragraph, together with any text that follows it without a blank
 * line. A heading cannot sit inside a paragraph, so the step is lifted out in front.
 */
function Paragraph({ children, ...props }: ComponentProps<"p">) {
  const [first, ...rest] = Children.toArray(children);
  if (!isValidElement(first) || first.type !== Step)
    return baseComponents.p({ children, ...props });
  const text = rest.filter((node) => typeof node !== "string" || node.trim());
  return (
    <>
      {first}
      {text.length ? baseComponents.p({ ...props, children: rest }) : null}
    </>
  );
}

const components = {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Alert,
  AlertTitle,
  AlertDescription,
  InView,
  TextAnimatorListDemo,
  PreviewContainer,
  PreviewGrid: ({ children }: { children: React.ReactNode }) => (
    <div className="not-prose my-8 grid w-full grid-cols-1 gap-4 @2xl/page:grid-cols-2">
      {children}
    </div>
  ),
  PreviewGridItem: ({
    title,
    fullWidth,
    children,
  }: {
    title?: string;
    fullWidth?: boolean;
    children: React.ReactNode;
  }) => (
    <div className={cn("flex min-w-0 flex-col gap-2", fullWidth && "@2xl/page:col-span-2")}>
      {title ? <p className="text-sm font-medium text-muted-foreground">{title}</p> : null}
      <div className="preview-light dark:preview-dark w-full overflow-x-auto rounded-lg border bg-muted/30">
        {children}
      </div>
    </div>
  ),
  ...baseComponents,
  p: Paragraph,
  ChangeLogComponents: ({ children }: { children: React.ReactNode }) => {
    return <div className="grid @2xl/page:grid-cols-2 gap-2 py-2">{children}</div>;
  },
  ChangeLogEntry: ({ href, children }: { children: React.ReactNode; href: string }) => {
    return (
      <Link
        href={href}
        className="block hover:[&_h3]:underline p-2 rounded-sm bg-muted [&_h3]:text-sm [&_h3]:font-medium [&_p]:text-muted-foreground [&_p]:text-sm"
      >
        {children}
      </Link>
    );
  },
  pre: ({
    className,
    __rawString__,
    __withMeta__,
    __src__,
    __event__,
    __copyId__,
    __label__,
    __windows__,
    __unix__,
    __bunCommand__,
    __npmCommand__,
    __pnpmCommand__,
    __yarnCommand__,
    ...props
  }: React.HTMLAttributes<HTMLPreElement> & {
    __copyId__?: string;
    __label__?: string;
    __rawString__?: string;
    __withMeta__?: boolean;
    __src__?: string;
    __event__?: Event["name"];
  } & NpmCommands &
    TouchCommands) => {
    if (__copyId__ && __rawString__) {
      return <CopyProxy id={`source-${__copyId__}`} value={__rawString__} />;
    }

    const language = (props as { "data-language"?: string })["data-language"];
    const npm = __npmCommand__ && __yarnCommand__ && __pnpmCommand__ && __bunCommand__;
    return (
      <CodeWindow
        label={__label__ ?? codeWindowLabel(language)}
        language={language}
        lines={__rawString__ ? __rawString__.trimEnd().split("\n").length : 0}
        copy={
          npm ? (
            <CopyNpmCommandButton
              commands={{ __npmCommand__, __yarnCommand__, __pnpmCommand__, __bunCommand__ }}
              className="code-window-copy"
            />
          ) : __windows__ && __unix__ ? (
            <CopyTouchCommandButton
              commands={{ __windows__, __unix__ }}
              className="code-window-copy"
            />
          ) : __rawString__ ? (
            <CopyButton
              value={__rawString__}
              src={__src__}
              event={__event__}
              className="code-window-copy"
            />
          ) : null
        }
      >
        <pre className={cn("code-window-body", inlineCodePreResetClasses, className)} {...props} />
      </CodeWindow>
    );
  },
  code: ({
    className,
    __html__,
    ...props
  }: HTMLAttributes<HTMLElement> & { __html__?: string }) => {
    if (__html__) {
      return (
        // biome-ignore lint/security/noDangerouslySetInnerHtml: highlighted at build time from our own docs.
        <code className={className} {...props} dangerouslySetInnerHTML={{ __html: __html__ }} />
      );
    }
    if (!isInlineCodeElement({ className, ...props })) {
      return <code className={className} {...props} />;
    }

    return <code className={cn(inlineCodeClassName, className)} {...props} />;
  },
  Image: ({ alt, ...props }: ComponentProps<"img">) => <img alt={alt} {...props} />,
  Callout,
  ComponentPreview,
  SingleComponentPreview,
  ComponentExample,
  ComponentSource,
  ComponentFiles,
  RegistryInstall,
  PropsTable,
  AspectRatio,
  CodeBlockWrapper: ({ ...props }) => <CodeBlockWrapper className="rounded-md border" {...props} />,
  Step,
  codetabs: CodeTabs,
  installtabs: InstallTabs,
  Steps: ({ ...props }) => (
    <div
      className="[&>h3]:step steps mb-12 ml-4 border-l border-border pl-8 [counter-reset:step]"
      {...props}
    />
  ),
  Tabs: ({ className, ...props }: ComponentProps<typeof Tabs>) => (
    <Tabs className={cn("relative mt-6 w-full", className)} {...props} />
  ),
  TabsList: ({ className, ...props }: ComponentProps<typeof TabsList>) => (
    <TabsList
      className={cn("w-full justify-start rounded-none border-b bg-transparent p-0", className)}
      {...props}
    />
  ),
  TabsTrigger: ({ className, ...props }: ComponentProps<typeof TabsTrigger>) => (
    <TabsTrigger
      className={cn(
        "relative h-9 rounded-none border-b-2 border-b-transparent bg-transparent px-4 pb-3 pt-2 font-semibold text-muted-foreground shadow-none transition-none data-[state=active]:border-b-primary data-[state=active]:text-foreground data-[state=active]:shadow-none",
        className,
      )}
      {...props}
    />
  ),

  TabsContent: ({ className, ...props }: ComponentProps<typeof TabsContent>) => (
    <TabsContent
      className={cn(
        "relative [&_h3.font-heading]:text-base [&_h3.font-heading]:font-semibold",
        className,
      )}
      {...props}
    />
  ),
  FrameworkDocs: ({ className, ...props }: ComponentProps<typeof FrameworkDocs>) => (
    <FrameworkDocs className={cn(className)} {...props} />
  ),
  Link: ({ className, ...props }: ComponentProps<typeof Link>) => (
    <Link className={cn("font-medium underline underline-offset-4", className)} {...props} />
  ),
  LinkedCard: ({ className, ...props }: ComponentProps<typeof Link>) => (
    <Link
      className={cn(
        "flex w-full flex-col items-center rounded-xl border bg-card p-6 text-card-foreground shadow transition-colors hover:bg-muted/50 @lg/page:p-10",
        className,
      )}
      {...props}
    />
  ),
  CategoryIndex: (props: { category: string }) => <CategoryIndex {...props} />,
  CategoryIndexGrid,
  CategoryIndexLink,
  ComponentList: ({ children, className }: { children: React.ReactNode; className?: string }) => {
    return (
      <div className="@container">
        <div
          className={cn(
            "relative grid max-w-full border border-muted bg-muted gap-0.5 overflow-hidden @lg/page:grid-cols-2 @3xl/page:grid-cols-3",
            className,
          )}
        >
          {children}
        </div>
      </div>
    );
  },
  ComponentListItem,
};

interface MdxProps {
  code: string;
  filePath?: string;
}

function stripImports(code: string) {
  const animataRegex = /^import\s+(\w+)\s+from\s+["']@\/animata\/([^"']+)["'];?\s*$/gm;
  const componentsRegex =
    /^import\s+\{?\s*\w+(?:\s*,\s*\w+)*\s*\}?\s+from\s+["']@\/components\/[^"']+["'];?\s*$/gm;
  const imports: Array<{ name: string; subpath: string }> = [];

  const stripFromSegment = (segment: string) => {
    let stripped = segment.replace(animataRegex, (_, name, subpath) => {
      imports.push({ name, subpath });
      return "";
    });
    stripped = stripped.replace(componentsRegex, "");
    return stripped;
  };

  // Only strip top-level MDX imports — not lines inside fenced code blocks.
  const strippedCode = code
    .split(/(```[\s\S]*?```)/g)
    .map((part) => (part.startsWith("```") ? part : stripFromSegment(part)))
    .join("");

  return { strippedCode, imports };
}

function resolveImports(imports: Array<{ name: string; subpath: string }>) {
  const resolved: Record<string, React.ComponentType<Record<string, unknown>>> = {};
  for (const { name, subpath } of imports) {
    resolved[name] = (props: Record<string, unknown>) => (
      <AnimataRenderer subpath={subpath} {...props} />
    );
  }
  return resolved;
}

const mdxOptions: Omit<CompileOptions, "outputFormat" | "providerImportSource"> & {
  useDynamicImport?: boolean;
} = {
  remarkPlugins: [remarkGfm, codeImport, remarkFileWindow],
  rehypePlugins: [
    setupCodeSnippet,
    rehypeSlug,
    [
      rehypePrettyCode,
      {
        // Token colors are CSS variables, set with the code window tokens in styles/mdx.css.
        theme: codeTheme,
        onVisitLine(node: LineElement) {
          if (node.children.length === 0) {
            node.children = [{ type: "text", value: " " }];
          }
          if (!node.properties.className) {
            node.properties.className = ["line"];
          }
        },
        onVisitHighlightedLine(node: LineElement) {
          (node.properties.className as string[]).push("line--highlighted");
        },
        onVisitHighlightedChars(node: LineElement) {
          node.properties.className = ["word--highlighted"];
        },
      } satisfies PrettyCodeOptions,
    ],
    rehypeEnableLineNumbers,
    rehypeCodeToHtml,
    [
      rehypeAutolinkHeadings,
      {
        properties: {
          className: ["anchor"],
          ariaLabel: "Link to section",
        },
      },
    ],
    postProcess,
    groupFileWindows,
    groupInstallTabs,
  ],
};

export async function Mdx({ code, filePath }: MdxProps) {
  const { strippedCode, imports } = stripImports(code);
  const dynamicComponents = imports.length > 0 ? resolveImports(imports) : {};

  const source = filePath ? new VFile({ value: strippedCode, path: filePath }) : strippedCode;

  return (
    <div className="mdx">
      <MDXRemote
        source={source}
        components={{ ...components, ...dynamicComponents }}
        options={{ mdxOptions: mdxOptions }}
      />
    </div>
  );
}
