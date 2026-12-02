"use client";

import { createContext, useContext } from "react";
import { siteConfig } from "@/config/site";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || siteConfig.url).replace(/\/$/, "");
export const UTILS_HREF = "/docs/setup#create-utilsts-file";

/** A file as it lands in a project: where it goes and what the CLI writes there. */
export type SourceFile = { path: string; content: string };

/** Everything a component needs besides its own files, read from the files' imports. */
export type SourceDependencies = {
  /** npm packages. */
  packages: string[];
  /** Other Animata components, which the CLI installs along with this one. */
  components: { title: string; href: string }[];
  /** shadcn/ui components. */
  ui: string[];
  /** Imports `cn()` from `@/lib/utils`. */
  utils: boolean;
};

export const NO_DEPENDENCIES: SourceDependencies = {
  packages: [],
  components: [],
  ui: [],
  utils: false,
};

type ComponentFilesValue = {
  files: SourceFile[];
  dependencies: SourceDependencies;
  /** Opens the Source tab, at one file when a path is given. */
  showSource?: (path?: string) => void;
  /** The file the Source tab was last asked to show; a new object each time it is asked. */
  requestedFile?: { path: string };
};

const ComponentFilesContext = createContext<ComponentFilesValue | null>(null);

export const ComponentFilesProvider = ComponentFilesContext.Provider;

export function useComponentFiles() {
  return useContext(ComponentFilesContext);
}

export function installCommands(dependencies: SourceDependencies) {
  const { packages, ui } = dependencies;
  const list = packages.join(" ");
  const shadcn = ui.length ? ` shadcn@latest add ${ui.join(" ")}` : "";
  const join = (install: string, dlx: string) =>
    [packages.length ? `${install} ${list}` : "", shadcn ? `${dlx}${shadcn}` : ""]
      .filter(Boolean)
      .join("\n");
  return {
    npm: join("npm install", "npx"),
    pnpm: join("pnpm add", "pnpm dlx"),
    yarn: join("yarn add", "yarn dlx"),
    bun: join("bun add", "bunx"),
  };
}

/**
 * Every file in one paste, each under a comment naming the path it goes to. What the files need
 * comes first, with full links, so the paste works on its own.
 */
export function formatSourceFiles(files: SourceFile[], dependencies?: SourceDependencies) {
  const needs: string[] = [];
  if (dependencies) {
    const { npm } = installCommands(dependencies);
    for (const line of npm.split("\n").filter(Boolean)) needs.push(`// Run: ${line}`);
    for (const component of dependencies.components) {
      needs.push(`// Also needs ${component.title}: ${SITE_URL}${component.href}`);
    }
    if (dependencies.utils) {
      needs.push(`// Uses cn() from @/lib/utils: ${SITE_URL}${UTILS_HREF}`);
    }
  }
  const body = files
    .map(({ path, content }) => {
      const heading = path.endsWith(".css") ? `/* ${path} */` : `// ${path}`;
      return `${heading}\n${content.trimEnd()}\n`;
    })
    .join("\n");
  return needs.length ? `${needs.join("\n")}\n\n${body}` : body;
}
