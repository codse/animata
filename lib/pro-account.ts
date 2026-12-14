import { siteConfig } from "@/config/site";

/** Set by the account app on .animata.design. It holds no secret: it only says someone signed in. */
export function hasSignedInHint(): boolean {
  return (
    typeof document !== "undefined" && /(?:^|;\s*)animata_signed_in=1(?:;|$)/.test(document.cookie)
  );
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
