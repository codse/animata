import { createHighlighterCoreSync } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import css from "shiki/langs/css.mjs";
import tsx from "shiki/langs/tsx.mjs";
import typescript from "shiki/langs/typescript.mjs";
import { codeTheme, tokenClass } from "@/lib/mdx/code-theme";
import { codeHtml } from "./code-html";

const LANGUAGES: Record<string, string> = {
  css: "css",
  js: "tsx",
  jsx: "tsx",
  ts: "typescript",
  tsx: "tsx",
};

let highlighter: ReturnType<typeof createHighlighterCoreSync> | undefined;

/**
 * Highlights code in the browser with the colors the docs get at build time. Heavy: load it in
 * `highlight.worker.ts` only.
 */
export function highlightCode(code: string, extension: string): string {
  highlighter ??= createHighlighterCoreSync({
    themes: [codeTheme],
    langs: [css, tsx, typescript],
    engine: createJavaScriptRegexEngine({ forgiving: true }),
  });
  const lines = highlighter.codeToTokensBase(code, {
    lang: LANGUAGES[extension] ?? "text",
    theme: codeTheme.name,
  });
  return codeHtml(
    lines.map((tokens) =>
      tokens.map(({ content, color }) => ({ content, className: tokenClass(color) })),
    ),
  );
}
