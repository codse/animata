"use client";

import Link from "next/link";

import { formatSourceFiles } from "@/components/component-files-context";
import { CopyButton } from "@/components/copy-button";
import { ProBadge } from "@/components/pro-badge";
import { ProInstall } from "@/components/registry-install";
import { siteConfig } from "@/config/site";
import type { ProSourceResult, useProSource } from "@/lib/pro-account";

/** Every copy gives all files, with what they need on top, like the free Source tab. */
export function formatProSource(result: ProSourceResult | null) {
  if (result?.state !== "files") return undefined;
  return formatSourceFiles(result.files, {
    packages: result.packages,
    components: [],
    ui: result.ui,
    utils: result.files.some((file) => file.content.includes("@/lib/utils")),
  });
}

/**
 * The Source tab of an Animata Pro component. The page and its preview are open to everyone; the
 * code is not in the page or its data at all. Signed-in members get it from their account; everyone
 * else sees how to get Pro, and members install it from the token-gated registry.
 */
export function ProSource({
  sourceId,
  signedIn,
  result,
}: { sourceId: string } & ReturnType<typeof useProSource>) {
  const [category, name] = sourceId.split("/");

  if (result?.state === "files") {
    const all = formatProSource(result) ?? "";
    return (
      <div className="pro-source-files">
        {result.files.map((file) => (
          <div key={file.path} className="code-window" data-language="tsx">
            <div className="code-window-bar">
              <span className="code-window-label">{file.path}</span>
              <CopyButton className="code-window-copy" value={all} />
            </div>
            <pre className="code-window-body">
              <code>{file.content}</code>
            </pre>
          </div>
        ))}
      </div>
    );
  }

  const account = `${siteConfig.accountUrl}/`;
  return (
    <div className="pro-source">
      <p className="pro-source-title">
        <ProBadge />
        <span>The source comes with Animata Pro.</span>
      </p>
      <p className="pro-source-text">
        Add your Pro token to <code>components.json</code> once. Then you, or your coding agent,
        install it like any other component:
      </p>
      {category && name ? <ProInstall category={category} name={name} /> : null}
      <p className="pro-source-actions">
        <a className="pro-source-primary" href={account}>
          {signedIn && result?.state !== "no-pro" ? "Your account" : "Get Pro"}
        </a>
        <Link className="pro-source-secondary" href="/pro#setup">
          Set up your token
        </Link>
      </p>
    </div>
  );
}
