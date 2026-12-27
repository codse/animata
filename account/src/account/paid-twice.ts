/** Second payments by one account: found with the purchase, and reported until an email is out. */
import type { Env } from "../shared/env.ts";

/** How long a run has to send an email before another run may try it. */
const CLAIM_MS = 10 * 60_000;

/** True while an account has Pro from this source and from another one too. */
const paidByBoth = (userId: string, source: string) =>
  `2 = (select count(distinct source = ${source}) from licence
         where user_id = ${userId} and status in ('active', 'trialing', 'past_due'))`;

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
      `insert into paid_twice (transaction_id, user_id, source, created_at)
       select ?1, ?2, ?3, ?4 where ${paidByBoth("?2", "?3")}
       on conflict (transaction_id) do nothing`,
    )
    .bind(purchase.transactionId, purchase.userId, purchase.source, now.toISOString());
}

/**
 * Sends the emails still owed. Each is claimed first, so two runs at once don't both send it, and
 * one that fails is owed again, for the next event or hourly run. An account that has since lost
 * either purchase is left out: refunding the other one would take its Pro away.
 */
export async function reportPaidTwice(
  env: Pick<Env, "DB">,
  send: (transactionId: string) => Promise<void>,
  now = new Date(),
): Promise<void> {
  const { results } = await env.DB.prepare(
    `update paid_twice set claimed_at = ?1
      where notified_at is null and (claimed_at is null or claimed_at < ?2)
        and ${paidByBoth("paid_twice.user_id", "paid_twice.source")}
      returning transaction_id`,
  )
    .bind(now.toISOString(), new Date(now.getTime() - CLAIM_MS).toISOString())
    .all<{ transaction_id: string }>();
  await Promise.all(
    results.map(async ({ transaction_id: id }) => {
      try {
        await send(id);
      } catch (error) {
        console.error(`transaction ${id} paid for Pro twice, and the email about it failed`, error);
        await env.DB.prepare("update paid_twice set claimed_at = null where transaction_id = ?1")
          .bind(id)
          .run();
        return;
      }
      await env.DB.prepare("update paid_twice set notified_at = ?1 where transaction_id = ?2")
        .bind(now.toISOString(), id)
        .run();
    }),
  );
}
