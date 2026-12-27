"use client";

import { memo, type ReactNode, useEffect, useMemo, useState } from "react";

import { CodeTabs, CodeWindow } from "@/components/code-window";
import { plainCodeHtml } from "@/lib/highlight/code-html";
import type { HighlightRequest, HighlightResponse } from "@/lib/highlight/highlight.worker";
import { inlineCodePreResetClasses } from "@/lib/inline-code";
import type { ProSourceFile } from "@/lib/pro-account";
import { cn } from "@/lib/utils";

type CodeFile = HighlightRequest[number];

/**
 * Highlighted HTML by file path. A worker does the work, so long files never hold up the page.
 * A file that is not ready, or a browser that cannot run the worker, shows plain code.
 */
function useHighlightedFiles(files: CodeFile[]) {
  const [html, setHtml] = useState<Record<string, string>>({});
  useEffect(() => {
    let worker: Worker;
    try {
      worker = new Worker(new URL("../lib/highlight/highlight.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      return;
    }
    let left = files.length;
    worker.onmessage = ({ data }: MessageEvent<HighlightResponse>) => {
      setHtml((current) => ({ ...current, [data.path]: data.html }));
      left -= 1;
      if (left === 0) worker.terminate();
    };
    worker.onerror = () => worker.terminate();
    worker.postMessage(files satisfies HighlightRequest);
    return () => worker.terminate();
  }, [files]);
  return html;
}

/** Memoized: one file getting its colors leaves the others alone. */
const File = memo(function File({
  file,
  html,
  copy,
}: {
  file: CodeFile;
  html?: string;
  copy: ReactNode;
}) {
  const lines = file.code.split("\n").length;
  const markup = useMemo(() => ({ __html: html ?? plainCodeHtml(file.code) }), [file, html]);
  const language = file.path.split(".").pop();
  return (
    <CodeWindow label={file.path} language={language} lines={lines} copy={copy}>
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: long lines scroll with the arrow keys. */}
      <pre tabIndex={0} className={cn("code-window-body", inlineCodePreResetClasses)}>
        <code
          data-language={language}
          data-line-numbers=""
          data-line-numbers-max-digits={String(lines).length}
          // biome-ignore lint/security/noDangerouslySetInnerHtml: our own code, escaped in codeHtml.
          dangerouslySetInnerHTML={markup}
        />
      </pre>
    </CodeWindow>
  );
});

/** A Pro component's files in the same code window as every free component's Source tab. */
export function ProSourceFiles({ files, copy }: { files: ProSourceFile[]; copy: ReactNode }) {
  const code = useMemo(
    () => files.map(({ path, content }) => ({ path, code: content.trimEnd() })),
    [files],
  );
  const html = useHighlightedFiles(code);
  const windows = code.map((file) => (
    <File key={file.path} file={file} html={html[file.path]} copy={copy} />
  ));
  if (windows.length === 1) return windows[0];
  return <CodeTabs files={JSON.stringify(code.map(({ path }) => path))}>{windows}</CodeTabs>;
}
