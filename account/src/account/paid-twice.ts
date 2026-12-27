/** Second payments by one account: found with the purchase, and reported until an email is out. */
import type { Env } from "../shared/env.ts";

/**
 * Notes a purchase when its account has Pro from something else too. It runs in the purchase's
 * own batch, after the licence is written, so of two payments at once the later one is noted.
 */
export function notePaidTwice(
  db: D1Database,
  purchase: { transactionId: string; userId: string; source: string },
  now: Date,
): D1PreparedStatement {
  return db
    .prepare(
      `insert into paid_twice (transaction_id, created_at)
       select ?1, ?2
        where 2 = (select count(distinct source = ?4) from licence
                    where user_id = ?3 and status in ('active', 'trialing', 'past_due'))
       on conflict (transaction_id) do nothing`,
    )
    .bind(purchase.transactionId, now.toISOString(), purchase.userId, purchase.source);
}

/** Sends the emails still owed. One that fails stays owed, for the next event or hourly run. */
export async function reportPaidTwice(
  env: Pick<Env, "DB">,
  send: (transactionId: string) => Promise<void>,
  now = new Date(),
): Promise<void> {
  const { results } = await env.DB.prepare(
    "select transaction_id from paid_twice where notified_at is null",
  ).all<{ transaction_id: string }>();
  for (const { transaction_id: id } of results) {
    try {
      await send(id);
      await env.DB.prepare("update paid_twice set notified_at = ?1 where transaction_id = ?2")
        .bind(now.toISOString(), id)
        .run();
    } catch (error) {
      console.error(`transaction ${id} paid for Pro twice, and the email about it failed`, error);
    }
  }
}
