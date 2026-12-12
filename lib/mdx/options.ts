import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { CompileOptions } from "@mdx-js/mdx";
import { toHtml } from "hast-util-to-html";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypePrettyCode, {
  type LineElement,
  type Options as PrettyCodeOptions,
} from "rehype-pretty-code";
import rehypeSlug from "rehype-slug";
import { codeImport } from "remark-code-import";
import remarkGfm from "remark-gfm";
import { createCssVariablesTheme } from "shiki";
import type { UnistNode, UnistTree } from "types/unist";
import { visit } from "unist-util-visit";
import { SHELL_LANGUAGES } from "./code-window-label";

/**
 * Remark and rehype plugins for the docs' MDX: code highlighting at build time, file windows,
 * install tabs and heading anchors. Server only: none of this ships to the browser.
 */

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

/** Files mounted from Animata Pro for this build (see scripts/pro.mjs). */
function mountedProFiles(): Set<string> {
  try {
    const manifest = JSON.parse(readFileSync(join(process.cwd(), "pro", "mounted.json"), "utf8"));
    return new Set(manifest.files ?? []);
  } catch {
    return new Set();
  }
}

/**
 * Stops a code block from importing Pro source into a page. Runs on the parsed tree, so it
 * sees the decoded meta whatever the fence's container or spelling. With `all` (Pro pages), any
 * file import is refused; otherwise only imports of mounted Pro files. A refused page is
 * left out of the build, and scripts/pro.mjs refuses such Pro pages before the build starts.
 */
export const remarkRejectFileImports =
  ({ all = false } = {}) =>
  () =>
  (tree: UnistTree, file: { path?: string }) => {
    const mounted = all ? null : mountedProFiles();
    visit(tree, "code", (node: MdastCode) => {
      const target = node.meta?.match(/(?:^|\s)file=(\S+)/)?.[1];
      if (!target) return;
      const targetPath = target.replace(/^<rootDir>\//, "").replace(/#.*$/, "");
      if (mounted && !mounted.has(targetPath)) return;
      throw new Error(`${file.path ?? "page"}: cannot import Pro source (${targetPath})`);
    });
  };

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

export function stripImports(code: string) {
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

export const mdxOptions: Omit<CompileOptions, "outputFormat" | "providerImportSource"> & {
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
