import { cn } from "@/lib/utils";

/** Keep inline code on one line. */
const inlineCodeWhitespaceClasses = "whitespace-nowrap";

/** Flat chip on the shade step: hairline edge, mono, no gradient or shadow. */
export const inlineCodeClassName = cn(
  "relative rounded-[6px] border px-[5px] py-px font-mono text-[0.86em]",
  inlineCodeWhitespaceClasses,
  "border-[hsl(var(--border))] bg-[hsl(var(--shade,var(--muted)))] text-[hsl(var(--foreground))]",
);

/** CSS for demo recipe prose — Tailwind can't scan dynamically prefixed utilities. */
export const inlineCodeProseCss = `
  .demo-notes-prose :is(p, li, td, th, dd, figcaption) code {
    position: relative;
    white-space: nowrap;
    border-radius: 6px;
    padding: 1px 5px;
    font-family: var(--font-mono, ui-monospace, monospace);
    font-size: 0.86em;
    border: 1px solid hsl(var(--border));
    background: hsl(var(--shade, var(--muted)));
    color: hsl(var(--foreground));
  }
`;

type InlineCodeProps = {
  className?: string;
  "data-language"?: string;
  "data-theme"?: string;
};

/** True only for backtick inline code — not Shiki / rehype-pretty-code blocks. */
export function isInlineCodeElement({ className, ...props }: InlineCodeProps = {}) {
  if (className?.includes("language-")) return false;
  if (props["data-language"]) return false;
  if (props["data-theme"]) return false;
  return true;
}

/** Defense-in-depth on docs \`<pre>\` — chip classes must never land on block code. */
export const inlineCodePreResetClasses = cn(
  "[&_code]:m-0 [&_code]:rounded-none [&_code]:border-0 [&_code]:bg-transparent [&_code]:p-0",
  "[&_code]:shadow-none [&_code]:[text-shadow:none] [&_code]:text-inherit",
  "[&_code]:whitespace-pre [&_code]:font-[inherit] [&_code]:text-[inherit]",
  "dark:[&_code]:bg-transparent dark:[&_code]:shadow-none dark:[&_code]:[text-shadow:none]",
);
