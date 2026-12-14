/** The payment provider's webhook: verified, applied once, and in order. */
import type { Env } from "../shared/env.ts";
import {
  applyChange,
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
  if (typeof event.event_id !== "string" || typeof event.occurred_at !== "string" || !event.data) {
    return new Response("bad event", { status: 400 });
  }

  const seen = await env.DB.prepare(
    "insert into payment_event (event_id, type, received_at) values (?1, ?2, ?3) on conflict do nothing returning event_id",
  )
    .bind(event.event_id, event.event_type, now.toISOString())
    .first();
  if (!seen) return new Response("already applied");

  try {
    await applyEvent(env.DB, event, now);
  } catch (error) {
    // Let the provider retry: forget the event so the retry is not skipped as a duplicate.
    await env.DB.prepare("delete from payment_event where event_id = ?1")
      .bind(event.event_id)
      .run();
    throw error;
  }
  return new Response("ok");
}

async function applyEvent(db: D1Database, event: PaymentEvent, now: Date) {
  const change = licenceChange(event);
  if (!change) return;
  const current =
    (await findLicence(db, "select * from licence where user_id = ?1", change.userId)) ??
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
    (await findLicence(db, "select * from licence where customer_id = ?1", change.customerId));
  const userId = current?.user_id ?? change.userId;
  if (!userId) return; // An event for nobody this app knows, such as a purchase made elsewhere.
  const user = await db.prepare(`select id from "user" where id = ?1`).bind(userId).first();
  if (!user) return;
  const next = applyChange(current, change, userId, event.occurred_at);
  if (!next) return;
  await db
    .prepare(
      `insert into licence (user_id, status, customer_id, subscription_id, transaction_id, period_ends_at, event_at, updated_at)
       values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
       on conflict (user_id) do update set status = ?2, customer_id = ?3, subscription_id = ?4,
         transaction_id = ?5, period_ends_at = ?6, event_at = ?7, updated_at = ?8`,
    )
    .bind(
      next.user_id,
      next.status,
      next.customer_id,
      next.subscription_id,
      next.transaction_id,
      next.period_ends_at,
      next.event_at,
      now.toISOString(),
    )
    .run();
}
