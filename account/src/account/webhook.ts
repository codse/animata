/** The payment provider's webhook: verified, applied once, and in order. */
import type { Env } from "../shared/env.ts";
import {
  applyChange,
  eventInstant,
  type LicenceRow,
  licenceChange,
  type PaymentEvent,
} from "../shared/licence.ts";
import { verifyWebhookSignature } from "../shared/paddle.ts";

async function findLicence(
  db: D1Database,
  sql: string,
  value: string | null,
): Promise<LicenceRow | null> {
  return value ? db.prepare(sql).bind(value).first<LicenceRow>() : null;
}

export async function handlePaymentWebhook(
  request: Request,
  env: Env,
  now = new Date(),
): Promise<Response> {
  const raw = await request.text();
  const valid = await verifyWebhookSignature(
    raw,
    request.headers.get("paddle-signature"),
    env.PADDLE_WEBHOOK_SECRET ?? "",
    Math.floor(now.getTime() / 1000),
  );
  if (!valid) return new Response("bad signature", { status: 401 });

  let event: PaymentEvent;
  try {
    event = JSON.parse(raw) as PaymentEvent;
  } catch {
    return new Response("bad body", { status: 400 });
  }
  const occurredAt = typeof event.occurred_at === "string" ? eventInstant(event.occurred_at) : null;
  if (
    typeof event.event_id !== "string" ||
    typeof event.event_type !== "string" ||
    !occurredAt ||
    !event.data
  ) {
    return new Response("bad event", { status: 400 });
  }

  const seen = env.DB.prepare("select 1 from payment_event where event_id = ?1").bind(
    event.event_id,
  );
  if (await seen.first()) return new Response("already applied");

  // The event is recorded in the same batch as its effect, so one never lands without the other.
  // A duplicate delivered at the same moment fails the insert, the batch rolls back, and the
  // provider's retry then finds the event recorded.
  const mark = env.DB.prepare(
    "insert into payment_event (event_id, type, received_at) values (?1, ?2, ?3)",
  ).bind(event.event_id, event.event_type, now.toISOString());
  const effect = await planEvent(env.DB, event, occurredAt, now);
  try {
    await env.DB.batch([mark, ...effect]);
  } catch (error) {
    if (await seen.first()) return new Response("already applied");
    throw error;
  }
  return new Response("ok");
}

const UPSERT = `insert into licence (user_id, status, customer_id, subscription_id, transaction_id, period_ends_at, event_at, updated_at)
  values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
  on conflict (user_id) do update set status = excluded.status, customer_id = excluded.customer_id,
    subscription_id = excluded.subscription_id, transaction_id = excluded.transaction_id,
    period_ends_at = excluded.period_ends_at, event_at = excluded.event_at, updated_at = excluded.updated_at
  where excluded.event_at >= licence.event_at`;

/** The statements that apply an event; empty when it changes nothing. */
async function planEvent(
  db: D1Database,
  event: PaymentEvent,
  occurredAt: string,
  now: Date,
): Promise<D1PreparedStatement[]> {
  const change = licenceChange(event);
  if (!change) return [];
  const refund = change.status === "refunded";
  // A refund ends only the purchase it refunds: it is matched by transaction or subscription,
  // never by customer, who may hold another purchase.
  const current =
    (refund
      ? null
      : await findLicence(db, "select * from licence where user_id = ?1", change.userId)) ??
    (await findLicence(
      db,
      "select * from licence where subscription_id = ?1",
      change.subscriptionId,
    )) ??
    (await findLicence(
      db,
      "select * from licence where transaction_id = ?1",
      change.transactionId,
    )) ??
    (refund
      ? null
      : await findLicence(db, "select * from licence where customer_id = ?1", change.customerId));

  if (refund && !current) {
    // The refund came before its purchase: keep it. Whichever of the two commits second applies
    // it, because both batches end with the same reconcile statement and D1 runs batches one at
    // a time.
    if (!change.transactionId) return [];
    return [
      db
        .prepare(
          "insert into pending_refund (transaction_id, event_at) values (?1, ?2) on conflict do nothing",
        )
        .bind(change.transactionId, occurredAt),
      reconcileRefund(db, change.transactionId, now),
    ];
  }

  const userId = current?.user_id ?? change.userId;
  if (!userId) return []; // An event for nobody this app knows, such as a purchase made elsewhere.
  const user = await db.prepare(`select id from "user" where id = ?1`).bind(userId).first();
  if (!user) return [];
  const next = applyChange(current, change, userId, occurredAt);
  if (!next) return [];
  const write = [
    db
      .prepare(UPSERT)
      .bind(
        next.user_id,
        next.status,
        next.customer_id,
        next.subscription_id,
        next.transaction_id,
        next.period_ends_at,
        next.event_at,
        now.toISOString(),
      ),
  ];
  if (change.transactionId) write.push(reconcileRefund(db, change.transactionId, now));
  return write;
}

/**
 * Ends the licence a transaction bought when a refund for it is waiting, and carries the refund's
 * time, so an older event delivered later can't bring access back.
 */
function reconcileRefund(db: D1Database, transactionId: string, now: Date): D1PreparedStatement {
  return db
    .prepare(
      `update licence set status = 'refunded', period_ends_at = null, updated_at = ?2,
         event_at = max(event_at, (select event_at from pending_refund where transaction_id = ?1))
        where transaction_id = ?1
          and exists (select 1 from pending_refund where transaction_id = ?1)`,
    )
    .bind(transactionId, now.toISOString());
}
