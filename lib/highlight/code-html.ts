export type CodeToken = { content: string; className?: string | null };

const escapeHtml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Code lines in the markup that the docs' code windows style (styles/mdx.css). */
export function codeHtml(lines: CodeToken[][]): string {
  return lines
    .map((tokens) => {
      const html = tokens
        .map(({ content, className }) =>
          className
            ? `<span class="${className}">${escapeHtml(content)}</span>`
            : escapeHtml(content),
        )
        .join("");
      return `<span data-line="">${html || " "}</span>`;
    })
    .join("\n");
}

/** The same lines without colors, for the moment before they are highlighted. */
export const plainCodeHtml = (code: string) =>
  codeHtml(code.split(/\r?\n/).map((content) => [{ content }]));
