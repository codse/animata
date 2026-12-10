import Link from "next/link";
import type React from "react";
import { Children, type ComponentProps, type HTMLAttributes, isValidElement } from "react";
import type { NpmCommands, TouchCommands } from "types/unist";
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
import { ProInstall, RegistryInstall } from "@/components/registry-install";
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
import { codeWindowLabel } from "@/lib/mdx/code-window-label";
import { cn } from "@/lib/utils";
import { baseComponents } from "./mdx-base-components";

/** The components docs MDX renders with. */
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
export const mdxComponents = {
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
  ProInstall,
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

export function resolveImports(imports: Array<{ name: string; subpath: string }>) {
  const resolved: Record<string, React.ComponentType<Record<string, unknown>>> = {};
  for (const { name, subpath } of imports) {
    resolved[name] = (props: Record<string, unknown>) => (
      <AnimataRenderer subpath={subpath} {...props} />
    );
  }
  return resolved;
}
