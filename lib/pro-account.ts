import { siteConfig } from "@/config/site";

/** Set by the account app on .animata.design. It holds no secret: it only says someone signed in. */
export function hasSignedInHint(): boolean {
  return (
    typeof document !== "undefined" && /(?:^|;\s*)animata_signed_in=1(?:;|$)/.test(document.cookie)
  );
}

export type ProSourceFile = { path: string; content: string };

export type ProSourceResult =
  | { state: "files"; files: ProSourceFile[] }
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
    const body = (await response.json()) as { files?: ProSourceFile[] };
    const files = (body.files ?? []).filter(
      (f) => typeof f.path === "string" && typeof f.content === "string",
    );
    return files.length ? { state: "files", files } : { state: "error" };
  } catch {
    return { state: "error" };
  }
}
