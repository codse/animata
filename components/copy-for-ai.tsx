"use client";

import { ArrowUpRight, Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type CopyState = "idle" | "copied" | "error";

const LABEL: Record<CopyState, string> = {
  idle: "Copy for AI",
  copied: "Copied",
  error: "Copy failed",
};

async function copyMarkdown(url: string) {
  const text = fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${response.status}`);
    return response.text();
  });
  // Safari keeps the click's permission only when the clipboard write starts before the fetch resolves.
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    const blob = text.then((value) => new Blob([value], { type: "text/plain" }));
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    return;
  }
  await navigator.clipboard.writeText(await text);
}

/** Copies the page as Markdown: description, install command, props and full source. */
export function CopyForAI({ markdownHref }: { markdownHref: string }) {
  const [state, setState] = useState<CopyState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await copyMarkdown(markdownHref);
      setState("copied");
    } catch {
      setState("error");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  }

  return (
    <div className="copy-for-ai">
      <button type="button" onClick={copy}>
        {state === "copied" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
        <span role="status">{LABEL[state]}</span>
      </button>
      <a href={markdownHref} target="_blank" rel="noreferrer" aria-label="Open as Markdown">
        .md
        <ArrowUpRight size={12} aria-hidden />
      </a>
    </div>
  );
}
