/** The payment provider's webhook: verified, applied once, and in order. */
import { type Env, mayBuy } from "../shared/env.ts";
import {
  applyChange,
  eventInstant,
  hasAccess,
  isForProduct,
  isPartRefund,
  type LicenceRow,
  licenceChange,
  licenceSource,
  type PaymentEvent,
} from "../shared/licence.ts";
import type { Track } from "../shared/metrics.ts";
import { verifyWebhookSignature } from "../shared/paddle.ts";
import { proFrom } from "../shared/pro-from.ts";
import { isRefundedInFull } from "./paddle-api.ts";
import { notePaidTwice } from "./paid-twice.ts";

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
  track?: Track,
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
  const { statements: effect, metric } = await planEvent(env, event, occurredAt, now);
  try {
    await env.DB.batch([mark, ...effect]);
  } catch (error) {
    if (await seen.first()) return new Response("already applied");
    throw error;
  }
  if (metric) track?.(metric.name, metric.properties);
  return new Response("ok");
}

type Plan = {
  statements: D1PreparedStatement[];
  /** Set when the event is a first sale of Pro, or a refund of one. */
  metric?: {
    name: Parameters<Track>[0];
    properties: Parameters<Track>[1];
  };
};

/**
 * An event's money in whole units: the price without tax, and what is left after the provider's
 * fee. The payout totals are in the currency we are paid in, so sales in any currency add up.
 */
function money(totals: unknown) {
  const sums = (totals ?? {}) as Record<string, string | null | undefined>;
  const units = (value: string | null | undefined) => Number(value ?? 0) / 100;
  return {
    revenue: units(sums.subtotal) - units(sums.discount),
    earnings: units(sums.earnings),
    currency: sums.currency_code ?? null,
  };
}

// Fields an event leaves out keep the value in the stored row at write time, not the value read
// while planning, so two events at once can't undo each other. Rows are per source (one
// subscription or one purchase), so an event only ever changes the row of the thing it is about.
const UPSERT = `insert into licence (source, user_id, status, customer_id, subscription_id, transaction_id, period_ends_at, event_at, updated_at)
  values (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
  on conflict (source) do update set
    status = excluded.status,
    customer_id = coalesce(excluded.customer_id, licence.customer_id),
    subscription_id = coalesce(excluded.subscription_id, licence.subscription_id),
    transaction_id = coalesce(excluded.transaction_id, licence.transaction_id),
    period_ends_at = coalesce(excluded.period_ends_at, licence.period_ends_at),
    event_at = excluded.event_at,
    updated_at = excluded.updated_at
  where excluded.event_at >= licence.event_at`;

/**
 * The event, with a refund marked as full when nothing is left of the payment. If the provider
 * can't be asked, this throws, so it sends the event again.
 */
async function withWholeRefund(env: Env, event: PaymentEvent): Promise<PaymentEvent> {
  const { transaction_id: id } = event.data;
  if (!isPartRefund(event) || typeof id !== "string") return event;
  if (!(await isRefundedInFull(env, id))) return event;
  return { ...event, data: { ...event.data, type: "full" } };
}

/** The statements that apply an event (none when it changes nothing), and what to count. */
async function planEvent(
  env: Env,
  event: PaymentEvent,
  occurredAt: string,
  now: Date,
): Promise<Plan> {
  const db = env.DB;
  const change = licenceChange(await withWholeRefund(env, event));
  const nothing: Plan = { statements: [] };
  if (!change) return nothing;

  if (change.status === "refunded") {
    // A refund is recorded, then applied by the reconcile statement, which matches licence rows
    // as they are at write time by the refunded transaction or subscription, never by customer.
    // A refund that matches nothing yet waits for its purchase, which runs the same statement.
    if (!change.transactionId) return nothing;
    // The payment account sells other products too, and one refund can come as two events, so only
    // the one that ends a licence counts.
    const sold = await findLicence(
      db,
      "select * from licence where transaction_id = ?1 and status != 'refunded'",
      change.transactionId,
    );
    const statements = [
      db
        .prepare(
          `insert into refund (transaction_id, subscription_id, event_at) values (?1, ?2, ?3)
           on conflict (transaction_id) do nothing`,
        )
        .bind(change.transactionId, change.subscriptionId, occurredAt),
      reconcileRefunds(db, change.transactionId, change.subscriptionId, now),
    ];
    if (!sold) return { statements };
    const days = (Date.parse(occurredAt) - Date.parse(sold.event_at)) / 86_400_000;
    return {
      statements,
      metric: {
        name: "pro_refunded",
        properties: {
          ...money(event.data.payout_totals ?? event.data.totals),
          chargeback: event.data.action === "chargeback",
          days_since_purchase: Math.max(0, Math.floor(days)),
        },
      },
    };
  }

  const source = licenceSource(change);
  if (!source) return nothing;
  const current = await findLicence(db, "select * from licence where source = ?1", source);
  // Runs even when the event itself is stale, so a refund still lands on the row that its
  // purchase or subscription paid for.
  const reconcile = reconcileRefunds(db, change.transactionId, change.subscriptionId, now);
  // Only the user id this app put on the checkout counts. The payment account can sell other
  // products to the same customer, so a customer id alone says nothing about Pro.
  const userId = current?.user_id ?? change.userId;
  if (!userId) return nothing;
  if (!current) {
    // Failing here makes the provider send the event again, so a sale is never lost to a setting.
    if (!env.PADDLE_PRODUCT_ID) throw new Error("PADDLE_PRODUCT_ID is not set");
    if (!isForProduct(event.data, env.PADDLE_PRODUCT_ID)) {
      console.warn(`payment event ${event.event_id} ignored: not for Animata Pro`);
      return nothing;
    }
  }
  const user = await db
    .prepare(`select email, emailVerified from "user" where id = ?1`)
    .bind(userId)
    .first<{ email: string; emailVerified: number }>();
  if (!user) {
    console.error(`payment event ${event.event_id} is for an account that doesn't exist`);
    return nothing;
  }
  // In sandbox, a test payment only grants access to the listed testers, whoever started it.
  // Every other change still applies, so removing a tester from the list can't keep them in or
  // leave their licence's status stale.
  if (hasAccess(change) && !hasAccess(current) && !mayBuy(env, user)) {
    // The event still counts as applied, so leave a trace of why this payment granted nothing.
    console.warn(`payment event ${event.event_id} ignored: not a sandbox buyer`);
    return nothing;
  }
  const next = applyChange(current, change, userId, occurredAt);
  if (!next) return { statements: [reconcile] };
  const statements = [
    db
      .prepare(UPSERT)
      .bind(
        next.source,
        next.user_id,
        next.status,
        change.customerId,
        change.subscriptionId,
        change.transactionId,
        change.periodEndsAt,
        next.event_at,
        now.toISOString(),
      ),
    reconcile,
  ];
  if (event.event_type !== "transaction.completed") return { statements };
  // A subscription's own event can arrive before its first payment. Later payments are renewals.
  if (change.transactionId && !current?.transaction_id)
    statements.push(
      notePaidTwice(db, { transactionId: change.transactionId, userId, source }, now),
    );
  if (current) return { statements };
  const { details, custom_data: custom } = event.data as {
    details?: { totals?: unknown; payout_totals?: unknown };
    custom_data?: { from?: unknown } | null;
  };
  return {
    statements,
    metric: {
      name: "pro_purchased",
      properties: { ...money(details?.payout_totals ?? details?.totals), ...proFrom(custom?.from) },
    },
  };
}

/** Refunds that match a licence by its transaction or subscription, and are not older than it. */
const MATCHING_REFUND = `from refund r
  where (r.transaction_id = licence.transaction_id
         or (r.subscription_id is not null and r.subscription_id = licence.subscription_id))
    and r.event_at >= licence.event_at`;

/**
 * Ends the licence row that a refunded transaction or subscription paid for, checked against the
 * stored row inside the batch, and carries the refund's time so an older event delivered later
 * can't bring access back. A refund older than the licence's latest state (a subscription that
 * went on after one refunded payment) changes nothing.
 */
function reconcileRefunds(
  db: D1Database,
  transactionId: string | null,
  subscriptionId: string | null,
  now: Date,
): D1PreparedStatement {
  return db
    .prepare(
      `update licence set status = 'refunded', period_ends_at = null, updated_at = ?3,
         event_at = (select max(r.event_at) ${MATCHING_REFUND})
        where (transaction_id = ?1 or source = ?1 or (?2 is not null and subscription_id = ?2))
          and exists (select 1 ${MATCHING_REFUND})`,
    )
    .bind(transactionId, subscriptionId, now.toISOString());
}
