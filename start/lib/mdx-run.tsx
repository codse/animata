import { type ComponentType, useMemo } from "react";
import * as runtime from "react/jsx-runtime";
import { mdxComponents, resolveImports } from "@/components/mdx-map";

type MdxModule = { default: ComponentType<{ components?: Record<string, unknown> }> };

/** Evaluates MDX compiled at build time (function-body output). Same as @mdx-js/mdx runSync. */
function runMdx(code: string): MdxModule {
  // biome-ignore lint/security/noGlobalEval: our own MDX, compiled at build time.
  return new Function(code)({ ...runtime, baseUrl: "/" }) as MdxModule;
}

export type CompiledMdx = { code: string; imports: Array<{ name: string; subpath: string }> };

export function MdxContent({ mdx }: { mdx: CompiledMdx }) {
  const Content = useMemo(() => runMdx(mdx.code).default, [mdx.code]);
  const components = useMemo(
    () => ({ ...mdxComponents, ...(mdx.imports.length ? resolveImports(mdx.imports) : {}) }),
    [mdx.imports],
  );
  return (
    <div className="mdx">
      <Content components={components} />
    </div>
  );
}
