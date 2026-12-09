import { MDXRemote } from "next-mdx-remote/rsc";
import { VFile } from "vfile";
import { mdxOptions, stripImports } from "@/lib/mdx/options";
import { mdxComponents as components, resolveImports } from "./mdx-map";

interface MdxProps {
  code: string;
  filePath?: string;
}

export async function Mdx({ code, filePath }: MdxProps) {
  const { strippedCode, imports } = stripImports(code);
  const dynamicComponents = imports.length > 0 ? resolveImports(imports) : {};

  const source = filePath ? new VFile({ value: strippedCode, path: filePath }) : strippedCode;

  return (
    <div className="mdx">
      <MDXRemote
        source={source}
        components={{ ...components, ...dynamicComponents }}
        options={{ mdxOptions: mdxOptions }}
      />
    </div>
  );
}
