/** A record of which account installed or opened which Pro item, kept in our own database only. */

/** How the Source tab on animata.design is named in the record; an install carries its token's id. */
export const VIA_SITE = "site";

/** The shadcn CLI asks for an item more than once per install, seconds apart. */
const SAME_USE_MS = 60_000;

/**
 * Counts one use, and says whether it was a new one: the same item asked for again within a minute,
 * in the same way, is still the same use. Failing to count never keeps a member from their code.
 */
export async function recordUse(
  db: D1Database,
  use: { userId: string; item: string; via: string },
  now = new Date(),
): Promise<boolean> {
  try {
    const counted = await db
      .prepare(
        `insert into pro_use (user_id, item, via, first_at, last_at, count)
         values (?1, ?2, ?3, ?4, ?4, 1)
         on conflict (user_id, item, via) do update set
           first_at = min(first_at, excluded.first_at),
           last_at = max(last_at, excluded.last_at),
           count = count + 1
         where pro_use.last_at <= ?5
         returning count`,
      )
      .bind(
        use.userId,
        use.item,
        use.via,
        now.toISOString(),
        new Date(now.getTime() - SAME_USE_MS).toISOString(),
      )
      .first();
    return counted !== null;
  } catch (error) {
    console.error("use not recorded", error);
    return true;
  }
}
