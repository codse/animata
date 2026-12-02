"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import {
  formatSourceFiles,
  installCommands,
  type SourceDependencies,
  useComponentFiles,
} from "@/components/component-files-context";
import { CopyNpmCommandButton } from "@/components/copy-button";
import { useCopyReset } from "@/hooks/use-copy-reset";

/** Matches the MDX `<Step>` heading, so these steps number along with the page's own. */
const STEP_CLASS = "font-heading relative scroll-m-20 font-semibold tracking-tight";

function CopyAllFiles() {
  const value = useComponentFiles();
  const [copied, setCopied] = useCopyReset();
  if (!value) return null;
  const { files, dependencies } = value;
  return (
    <button
      type="button"
      className="component-files-copy component-files-copy-all"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(formatSourceFiles(files, dependencies));
          setCopied(true);
        } catch {
          setCopied(false);
        }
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
  const { packages, components, ui } = dependencies;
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
