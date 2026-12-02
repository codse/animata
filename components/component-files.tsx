"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { createContext, useContext } from "react";
import { useCopyReset } from "@/hooks/use-copy-reset";

/** A file as it lands in a project: where it goes and what the CLI writes there. */
export type SourceFile = { path: string; content: string };

export type SourceDependencies = {
  packages: string[];
  components: { title: string; href: string }[];
};

type ComponentFilesValue = {
  files: SourceFile[];
  dependencies: SourceDependencies;
  showSource?: () => void;
};

const ComponentFilesContext = createContext<ComponentFilesValue | null>(null);

export const ComponentFilesProvider = ComponentFilesContext.Provider;

/** Every file in one paste, each under a comment naming the path it goes to. */
export function formatSourceFiles(files: SourceFile[]) {
  return files
    .map(({ path, content }) => {
      const heading = path.endsWith(".css") ? `/* ${path} */` : `// ${path}`;
      return `${heading}\n${content.trimEnd()}\n`;
    })
    .join("\n");
}

function CopyAllFiles({ files }: { files: SourceFile[] }) {
  const [copied, setCopied] = useCopyReset();
  return (
    <button
      type="button"
      className="component-files-copy"
      onClick={() => {
        navigator.clipboard.writeText(formatSourceFiles(files));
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

function Dependencies({ dependencies }: { dependencies: SourceDependencies }) {
  const { packages, components } = dependencies;
  if (!packages.length && !components.length) return null;
  return (
    <p className="component-files-needs">
      Also needs{" "}
      {packages.length > 0 && (
        <>
          <code>npm install {packages.join(" ")}</code>
          {components.length > 0 && " and "}
        </>
      )}
      {components.map((component, index) => (
        <span key={component.href}>
          {index > 0 && (index === components.length - 1 ? " and " : ", ")}
          <Link href={component.href}>{component.title}</Link>
        </span>
      ))}
      .
    </p>
  );
}

/** Top of the Source tab: what the files need, and one button to copy them all. */
export function SourceSummary() {
  const value = useContext(ComponentFilesContext);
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
        <CopyAllFiles files={files} />
      </div>
      <Dependencies dependencies={dependencies} />
    </div>
  );
}

/**
 * The manual install step: where each file goes, with the code one tab away. The same list
 * feeds the Source tab and the CLI, so the steps can never miss a file.
 */
export function ComponentFiles() {
  const value = useContext(ComponentFilesContext);
  if (!value?.files.length) return null;
  const { files, dependencies, showSource } = value;
  return (
    <div className="component-files">
      <p>Create these files and paste in the code from the Source tab.</p>
      <ul className="component-files-list">
        {files.map(({ path }) => (
          <li key={path}>
            <span className="code-tab-dot" data-ext={path.split(".").pop()} aria-hidden />
            {path}
          </li>
        ))}
      </ul>
      <Dependencies dependencies={{ packages: [], components: dependencies.components }} />
      <div className="component-files-actions">
        {showSource && (
          <button type="button" className="component-files-copy" onClick={showSource}>
            View source
          </button>
        )}
        <CopyAllFiles files={files} />
      </div>
    </div>
  );
}
