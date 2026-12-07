export const SHELL_LANGUAGES = new Set(["bash", "sh", "shell", "zsh"]);

/** Label shown in a code window's bar. */
export function codeWindowLabel(language?: string) {
  if (!language) return "Code";
  if (SHELL_LANGUAGES.has(language)) return "Terminal";
  return (
    { tsx: "TSX", jsx: "JSX", ts: "TypeScript", js: "JavaScript", css: "CSS", mdx: "MDX" }[
      language
    ] ?? language.toUpperCase()
  );
}
