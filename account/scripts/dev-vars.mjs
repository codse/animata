import { parseEnv } from "node:util";

/** A value from .dev.vars text as Wrangler reads it: quotes and inline comments removed. */
export function devVar(text, name) {
  return parseEnv(text)[name] ?? "";
}
