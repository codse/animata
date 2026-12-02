"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { createContext, useContext } from "react";
import { CopyNpmCommandButton } from "@/components/copy-button";
import { siteConfig } from "@/config/site";
import { useCopyReset } from "@/hooks/use-copy-reset";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || siteConfig.url).replace(/\/$/, "");
const UTILS_HREF = "/docs/setup#create-utilsts-file";
/** Matches the MDX `<Step>` heading, so these steps number along with the page's own. */
const STEP_CLASS = "font-heading relative scroll-m-20 font-semibold tracking-tight";

/** A file as it lands in a project: where it goes and what the CLI writes there. */
export type SourceFile = { path: string; content: string };

/** Everything a component needs besides its own files, read from the files' imports. */
export type SourceDependencies = {
  /** npm packages. */
  packages: string[];
  /** Other Animata components, which the CLI installs along with this one. */
  components: { title: string; href: string }[];
  /** shadcn/ui components. */
  ui: string[];
  /** Imports `cn()` from `@/lib/utils`. */
  utils: boolean;
};

export const NO_DEPENDENCIES: SourceDependencies = {
  packages: [],
  components: [],
  ui: [],
  utils: false,
};

type ComponentFilesValue = {
  files: SourceFile[];
  dependencies: SourceDependencies;
  /** Opens the Source tab, at one file when a path is given. */
  showSource?: (path?: string) => void;
  /** The file the Source tab was last asked to show; a new object each time it is asked. */
  requestedFile?: { path: string };
};

const ComponentFilesContext = createContext<ComponentFilesValue | null>(null);

export const ComponentFilesProvider = ComponentFilesContext.Provider;

export function useComponentFiles() {
  return useContext(ComponentFilesContext);
}

function installCommands(dependencies: SourceDependencies) {
  const { packages, ui } = dependencies;
  const list = packages.join(" ");
  const shadcn = ui.length ? ` shadcn@latest add ${ui.join(" ")}` : "";
  const join = (install: string, dlx: string) =>
    [packages.length ? `${install} ${list}` : "", shadcn ? `${dlx}${shadcn}` : ""]
      .filter(Boolean)
      .join("\n");
  return {
    npm: join("npm install", "npx"),
    pnpm: join("pnpm add", "pnpm dlx"),
    yarn: join("yarn add", "yarn dlx"),
    bun: join("bun add", "bunx"),
  };
}

/**
 * Every file in one paste, each under a comment naming the path it goes to. What the files need
 * comes first, with full links, so the paste works on its own.
 */
export function formatSourceFiles(files: SourceFile[], dependencies?: SourceDependencies) {
  const needs: string[] = [];
  if (dependencies) {
    const { npm } = installCommands(dependencies);
    for (const line of npm.split("\n").filter(Boolean)) needs.push(`// Run: ${line}`);
    for (const component of dependencies.components) {
      needs.push(`// Also needs ${component.title}: ${SITE_URL}${component.href}`);
    }
    if (dependencies.utils) {
      needs.push(`// Uses cn() from @/lib/utils: ${SITE_URL}${UTILS_HREF}`);
    }
  }
  const body = files
    .map(({ path, content }) => {
      const heading = path.endsWith(".css") ? `/* ${path} */` : `// ${path}`;
      return `${heading}\n${content.trimEnd()}\n`;
    })
    .join("\n");
  return needs.length ? `${needs.join("\n")}\n\n${body}` : body;
}

function CopyAllFiles() {
  const value = useComponentFiles();
  const [copied, setCopied] = useCopyReset();
  if (!value) return null;
  const { files, dependencies } = value;
  return (
    <button
      type="button"
      className="component-files-copy"
      onClick={() => {
        navigator.clipboard.writeText(formatSourceFiles(files, dependencies));
        setCopied(true);
      }}
    >
      {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
      <span role="status">
        {copied ? "Copied" : files.length > 1 ? "Copy all files" : "Copy file"}
      </span>
    </button>
  );
}

function ComponentLinks({ components }: { components: SourceDependencies["components"] }) {
  return components.map((component, index) => (
    <span key={component.href}>
      {index > 0 && (index === components.length - 1 ? " and " : ", ")}
      <Link href={component.href}>{component.title}</Link>
    </span>
  ));
}

function UtilsNote() {
  return (
    <>
      <code>cn()</code> from <code>@/lib/utils</code>, which shadcn/ui projects already have (
      <Link href={UTILS_HREF}>set it up</Link> if yours does not)
    </>
  );
}

/** One line under the Source tab's heading: everything the files need, or that they need nothing. */
function NeedsLine({ dependencies }: { dependencies: SourceDependencies }) {
  const { packages, components, ui, utils } = dependencies;
  const parts = [
    packages.length > 0 && (
      <span key="packages">
        {packages.map((name, index) => (
          <span key={name}>
            {index > 0 && ", "}
            <code>{name}</code>
          </span>
        ))}{" "}
        from npm
      </span>
    ),
    ui.length > 0 && (
      <span key="ui">
        shadcn/ui{" "}
        {ui.map((name, index) => (
          <span key={name}>
            {index > 0 && ", "}
            <code>{name}</code>
          </span>
        ))}
      </span>
    ),
    components.length > 0 && (
      <span key="components">
        <ComponentLinks components={components} />
      </span>
    ),
    utils && (
      <span key="utils">
        <UtilsNote />
      </span>
    ),
  ].filter(Boolean);
  if (!parts.length) {
    return <p className="component-files-needs">Nothing else to install.</p>;
  }
  return (
    <p className="component-files-needs">
      Needs{" "}
      {parts.map((part, index) => (
        <span key={(part as { key: string }).key}>
          {index > 0 && (index === parts.length - 1 ? " and " : ", ")}
          {part}
        </span>
      ))}
      .{components.length > 0 && " The CLI command installs the components for you."}
    </p>
  );
}

/** Top of the Source tab: what the files need, and one button to copy them all. */
export function SourceSummary() {
  const value = useComponentFiles();
  if (!value?.files.length) return null;
  const { files, dependencies } = value;
  return (
    <div className="component-files-summary">
      <div className="component-files-head">
        <p>
          {files.length === 1
            ? "Add this file to your project."
            : `Add these ${files.length} files to your project.`}
        </p>
        <CopyAllFiles />
      </div>
      <NeedsLine dependencies={dependencies} />
    </div>
  );
}

function InstallCommand({ dependencies }: { dependencies: SourceDependencies }) {
  const commands = installCommands(dependencies);
  return (
    <div className="code-window" data-language="bash">
      <div className="code-window-bar">
        <span className="code-window-label">Terminal</span>
        <CopyNpmCommandButton
          className="code-window-copy"
          commands={{
            __npmCommand__: commands.npm,
            __yarnCommand__: commands.yarn,
            __pnpmCommand__: commands.pnpm,
            __bunCommand__: commands.bun,
          }}
        />
      </div>
      <pre className="code-window-body">
        <code data-prompt="">
          {commands.npm.split("\n").map((line) => (
            <span key={line} data-line="">
              {line}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

/**
 * The manual install steps, built from the component's own imports: what to install, then where
 * each file goes, with the code one tab away. The same list feeds the Source tab and the CLI, so
 * the steps can never miss a file or a package. Renders as steps inside the page's `<Steps>`.
 */
export function ComponentFiles() {
  const value = useComponentFiles();
  if (!value?.files.length) return null;
  const { files, dependencies, showSource } = value;
  const { packages, components, ui, utils } = dependencies;
  const installs = packages.length > 0 || ui.length > 0;
  return (
    <>
      {(installs || components.length > 0) && (
        <>
          <h3 className={STEP_CLASS}>Install dependencies</h3>
          {installs && <InstallCommand dependencies={dependencies} />}
          {components.length > 0 && (
            <p className="component-files-needs">
              It also uses <ComponentLinks components={components} />. Add{" "}
              {components.length > 1 ? "them" : "it"} first, the same way.
            </p>
          )}
        </>
      )}
      <h3 className={STEP_CLASS}>Copy the source files</h3>
      <div className="component-files">
        <p>Create these files and paste in the code from the Source tab.</p>
        <ul className="component-files-list">
          {files.map(({ path }) => (
            <li key={path}>
              <span className="code-tab-dot" data-ext={path.split(".").pop()} aria-hidden />
              {showSource ? (
                <button type="button" onClick={() => showSource(path)}>
                  {path}
                </button>
              ) : (
                path
              )}
            </li>
          ))}
        </ul>
        {utils && (
          <p className="component-files-needs">
            Uses <UtilsNote />.
          </p>
        )}
        <div className="component-files-actions">
          {showSource && (
            <button
              type="button"
              className="component-files-copy"
              onClick={() => showSource(files[0].path)}
            >
              View source
            </button>
          )}
          <CopyAllFiles />
        </div>
      </div>
    </>
  );
}
