/** A record of which account installed or opened which Pro item, kept in our own database only. */

/** How the Source tab on animata.design is named in the record; an install carries its token's id. */
export const VIA_SITE = "site";

/** Counts one use. Failing to count never keeps a member from their code. */
export async function recordUse(
  db: D1Database,
  use: { userId: string; item: string; via: string },
  now = new Date(),
): Promise<void> {
  try {
    await db
      .prepare(
        `insert into pro_use (user_id, item, via, first_at, last_at, count)
         values (?1, ?2, ?3, ?4, ?4, 1)
         on conflict (user_id, item, via) do update set
           first_at = min(first_at, excluded.first_at),
           last_at = max(last_at, excluded.last_at),
           count = count + 1`,
      )
      .bind(use.userId, use.item, use.via, now.toISOString())
      .run();
  } catch (error) {
    console.error("use not recorded", error);
  }
}
