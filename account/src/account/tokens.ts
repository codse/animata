import { newToken, sha256Hex } from "../shared/token.ts";

export type TokenListRow = {
  id: string;
  name: string;
  hint: string;
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
};

export const EXPIRY_DAYS: Record<string, number | null> = { never: null, "30": 30, "90": 90 };

export async function listTokens(
  db: D1Database,
  userId: string,
  now = new Date(),
): Promise<TokenListRow[]> {
  const { results } = await db
    .prepare(
      `select id, name, hint, created_at, expires_at, last_used_at from pro_token
        where user_id = ?1 and revoked_at is null and (expires_at is null or expires_at > ?2)
        order by created_at desc`,
    )
    .bind(userId, now.toISOString())
    .all<TokenListRow>();
  return results;
}

export function cleanTokenName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  // Drop control characters (line breaks, escapes); everything else is shown escaped.
  const name = [...value]
    .filter((c) => c.charCodeAt(0) > 31 && c.charCodeAt(0) !== 127)
    .join("")
    .trim()
    .slice(0, 60);
  return name || null;
}

/** Creates a token and returns it; only its hash is stored, so this is the one time it exists in full. */
export async function createToken(
  db: D1Database,
  userId: string,
  name: string,
  expiryDays: number | null,
  maxTokens: number,
  now = new Date(),
): Promise<{ token: string } | { error: string }> {
  const token = newToken();
  const expires = expiryDays
    ? new Date(now.getTime() + expiryDays * 86_400_000).toISOString()
    : null;
  // The count and the insert are one statement, so two requests at once can't pass the cap together.
  const result = await db
    .prepare(
      `insert into pro_token (id, user_id, name, hash, hint, created_at, expires_at)
       select ?1, ?2, ?3, ?4, ?5, ?6, ?7
        where (select count(*) from pro_token
                where user_id = ?2 and revoked_at is null and (expires_at is null or expires_at > ?6)) < ?8`,
    )
    .bind(
      crypto.randomUUID(),
      userId,
      name,
      await sha256Hex(token),
      token.slice(-4),
      now.toISOString(),
      expires,
      maxTokens,
    )
    .run();
  if (result.meta.changes === 0) {
    return { error: `You can have ${maxTokens} tokens. Revoke one you no longer use first.` };
  }
  return { token };
}

export async function revokeToken(
  db: D1Database,
  userId: string,
  id: string,
  now = new Date(),
): Promise<boolean> {
  const result = await db
    .prepare(
      "update pro_token set revoked_at = ?1 where id = ?2 and user_id = ?3 and revoked_at is null",
    )
    .bind(now.toISOString(), id, userId)
    .run();
  return result.meta.changes > 0;
}
