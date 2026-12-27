import { createCssVariablesTheme } from "shiki/core";

/** Token colors are CSS variables, set with the code window tokens in styles/mdx.css. */
export const codeTheme = createCssVariablesTheme({
  name: "animata",
  variablePrefix: "--code-",
  variableDefaults: {},
  fontStyle: false,
});

/** Token colors as short classes (styles/mdx.css), in place of a long inline style per token. */
const TOKEN_CLASSES: Record<string, string> = {
  "--code-token-keyword": "t-k",
  "--code-token-constant": "t-c",
  "--code-token-function": "t-f",
  "--code-token-punctuation": "t-p",
  "--code-token-string": "t-s",
  "--code-token-string-expression": "t-s",
  "--code-token-comment": "t-m",
  "--code-token-parameter": "t-a",
  "--code-token-link": "t-l",
};

/** The class for a token's color. Null for plain code text, undefined for an unknown color. */
export function tokenClass(color: string | undefined): string | null | undefined {
  const variable = color?.match(/^var\((--code-[a-z-]+)\)$/)?.[1];
  if (variable === "--code-foreground") return null;
  return variable && TOKEN_CLASSES[variable];
}
