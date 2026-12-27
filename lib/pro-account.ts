import { useEffect, useState } from "react";
import { formatSourceFiles } from "@/components/component-files-context";
import { siteConfig } from "@/config/site";

/** Set by the account app on .animata.design. It holds no secret: it only says someone signed in. */
export function hasSignedInHint(): boolean {
  return (
    typeof document !== "undefined" && /(?:^|;\s*)animata_signed_in=1(?:;|$)/.test(document.cookie)
  );
}

/** Set beside it for someone who has Pro. It opens nothing: it only leaves out the Pro ads. */
export function hasProHint(): boolean {
  return typeof document !== "undefined" && /(?:^|;\s*)animata_pro=1(?:;|$)/.test(document.cookie);
}

const hintListeners = new Set<() => void>();

/** Calls back when the account app may have changed the Pro hint; returns a way to stop. */
export function onProHintChange(listener: () => void) {
  hintListeners.add(listener);
  return () => {
    hintListeners.delete(listener);
  };
}

export type ProSourceFile = { path: string; content: string };

export type ProSourceResult =
  | { state: "files"; files: ProSourceFile[]; packages: string[]; ui: string[] }
  | { state: "signed-out" }
  | { state: "no-pro" }
  | { state: "error" };

/**
 * One Pro component's files, for a signed-in Pro member. The account app answers with the
 * account cookie, which the browser sends because both hosts are on animata.design.
 */
export async function fetchProSource(item: string): Promise<ProSourceResult> {
  try {
    const response = await fetch(
      `${siteConfig.accountUrl}/api/source/${encodeURIComponent(item)}`,
      {
        credentials: "include",
      },
    );
    // The answer sets or clears the Pro hint, so whatever shows by it checks again.
    for (const listener of hintListeners) listener();
    if (response.status === 401) return { state: "signed-out" };
    if (response.status === 403) return { state: "no-pro" };
    if (!response.ok) return { state: "error" };
    const body = (await response.json()) as {
      files?: ProSourceFile[];
      dependencies?: unknown;
      registryDependencies?: unknown;
    };
    const files = (body.files ?? []).filter(
      (f) => typeof f.path === "string" && typeof f.content === "string",
    );
    const names = (list: unknown) =>
      Array.isArray(list) ? list.filter((d): d is string => typeof d === "string") : [];
    // shadcn/ui parts are plain names; anything else (a URL, utils) is not a separate install.
    const ui = names(body.registryDependencies).filter(
      (d) => /^[a-z0-9-]+$/.test(d) && d !== "utils",
    );
    return files.length
      ? { state: "files", files, packages: names(body.dependencies), ui }
      : { state: "error" };
  } catch {
    return { state: "error" };
  }
}

/**
 * A Pro component's files, once `enabled` and only for someone who is signed in. `signedIn` says
 * that a member may be here; `result` stays null until the account app has answered.
 */
export function useProSource(sourceId: string, enabled: boolean) {
  const [signedIn, setSignedIn] = useState(false);
  const [result, setResult] = useState<ProSourceResult | null>(null);
  useEffect(() => {
    const [category, name] = sourceId.split("/");
    if (!enabled || !category || !name || !hasSignedInHint()) return;
    setSignedIn(true);
    let live = true;
    fetchProSource(`${category}-${name}`).then((answer) => live && setResult(answer));
    return () => {
      live = false;
    };
  }, [sourceId, enabled]);
  return { signedIn, result };
}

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
