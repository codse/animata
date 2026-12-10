"use client";

import { CopyNpmCommandButton } from "@/components/copy-button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

const REGISTRY_BASE_URL = (process.env.NEXT_PUBLIC_APP_URL || siteConfig.url).replace(/\/$/, "");

interface RegistryInstallProps {
  category: string;
  name: string;
  className?: string;
}

export function RegistryInstall({ category, name, className }: RegistryInstallProps) {
  const url = `${REGISTRY_BASE_URL}/r/${category}/${name}.json`;
  const commands: Record<PackageManager, string> = {
    pnpm: `pnpm dlx shadcn@latest add ${url}`,
    npm: `npx shadcn@latest add ${url}`,
    yarn: `yarn dlx shadcn@latest add ${url}`,
    bun: `bunx shadcn@latest add ${url}`,
  };

  const base = `${REGISTRY_BASE_URL}/r/${category}/`;
  return (
    <div className={cn("code-window", className)} data-language="bash">
      <div className="code-window-bar">
        <span className="code-window-label">Terminal</span>
        <CopyNpmCommandButton
          className="code-window-copy"
          commands={{
            __npmCommand__: commands.npm,
            __yarnCommand__: commands.yarn,
            __pnpmCommand__: commands.pnpm,
            __bunCommand__: commands.bun,
          }}
        />
      </div>
      {/* The command reads first; the registry address recedes so the component name stands out. */}
      <pre className="code-window-body">
        <code data-prompt="">
          <span data-line="">
            npx shadcn@latest add <span className="code-window-dim">{base}</span>
            <span className="code-window-name">{name}</span>
            <span className="code-window-dim">.json</span>
          </span>
        </code>
      </pre>
    </div>
  );
}

/**
 * The install line of an Animata Pro component: the token-gated registry, by its short name.
 * Set up once in components.json (see /pro); the CLI then sends the token with every request.
 */
export function ProInstall({ category, name, className }: RegistryInstallProps) {
  const item = `@animata-pro/${category}-${name}`;
  return (
    <div className={cn("code-window", className)} data-language="bash">
      <div className="code-window-bar">
        <span className="code-window-label">Terminal</span>
        <CopyNpmCommandButton
          className="code-window-copy"
          commands={{
            __npmCommand__: `npx shadcn@latest add ${item}`,
            __yarnCommand__: `yarn dlx shadcn@latest add ${item}`,
            __pnpmCommand__: `pnpm dlx shadcn@latest add ${item}`,
            __bunCommand__: `bunx shadcn@latest add ${item}`,
          }}
        />
      </div>
      <pre className="code-window-body">
        <code data-prompt="">
          <span data-line="">
            npx shadcn@latest add <span className="code-window-dim">@animata-pro/</span>
            <span className="code-window-name">
              {category}-{name}
            </span>
          </span>
        </code>
      </pre>
    </div>
  );
}
