/** Licence states and how payment events move a licence between them. */

export type LicenceStatus = "active" | "trialing" | "past_due" | "paused" | "canceled" | "refunded";

/**
 * One row per thing that pays for Pro: a subscription, or a one-time purchase. An account has
 * Pro while any of its rows has access, so each row changes only with its own events.
 */
export type LicenceRow = {
  /** The subscription id, or the transaction id of a purchase with no subscription. */
  source: string;
  user_id: string;
  status: LicenceStatus;
  customer_id: string | null;
  subscription_id: string | null;
  transaction_id: string | null;
  period_ends_at: string | null;
  event_at: string;
};

/** Past due keeps access while the payment provider retries the charge. */
const ACCESS: ReadonlySet<string> = new Set(["active", "trialing", "past_due"]);

export function hasAccess(licence: Pick<LicenceRow, "status"> | null | undefined): boolean {
  return !!licence && ACCESS.has(licence.status);
}

/** The parts of a payment event this app uses, already verified. */
export type PaymentEvent = {
  event_id: string;
  event_type: string;
  occurred_at: string;
  data: Record<string, unknown>;
};

/** What an event says about a licence: who it belongs to and the new state. */
export type LicenceChange = {
  /** From the checkout's custom data, set by this app when it created the checkout. */
  userId: string | null;
  customerId: string | null;
  subscriptionId: string | null;
  transactionId: string | null;
  status: LicenceStatus;
  periodEndsAt: string | null;
};

const SUBSCRIPTION_STATUS: Record<string, LicenceStatus> = {
  active: "active",
  trialing: "trialing",
  past_due: "past_due",
  paused: "paused",
  canceled: "canceled",
};

const str = (value: unknown): string | null => (typeof value === "string" && value ? value : null);

function customUserId(data: Record<string, unknown>): string | null {
  const custom = data.custom_data;
  return custom && typeof custom === "object"
    ? str((custom as Record<string, unknown>).user_id)
    : null;
}

/**
 * Whether a transaction or subscription is for the given product. The browser can open a checkout
 * with any price and any custom data, so the account named on a payment says nothing about what
 * was bought.
 */
export function isForProduct(data: Record<string, unknown>, productId: string): boolean {
  const items = Array.isArray(data.items) ? data.items : [];
  return items.some(
    (item: { price?: { product_id?: unknown } | null } | null) =>
      item?.price?.product_id === productId,
  );
}

/**
 * An approved refund that the provider doesn't call full. It says so of every refund made per item,
 * even one that returns the whole payment, so only the transaction tells whether any money is left.
 */
export function isPartRefund({ event_type: type, data }: PaymentEvent): boolean {
  return (
    (type === "adjustment.created" || type === "adjustment.updated") &&
    data.action === "refund" &&
    data.status === "approved" &&
    data.type !== "full"
  );
}

/** The licence change an event describes, or null when the event does not touch licences. */
export function licenceChange(event: PaymentEvent): LicenceChange | null {
  const { event_type: type, data } = event;
  if (type === "transaction.completed") {
    return {
      userId: customUserId(data),
      customerId: str(data.customer_id),
      subscriptionId: str(data.subscription_id),
      transactionId: str(data.id),
      status: "active",
      periodEndsAt: null,
    };
  }
  if (type.startsWith("subscription.")) {
    const status = SUBSCRIPTION_STATUS[String(data.status)];
    if (!status) return null;
    const period = data.current_billing_period as { ends_at?: unknown } | null | undefined;
    return {
      userId: customUserId(data),
      customerId: str(data.customer_id),
      subscriptionId: str(data.id),
      transactionId: null,
      status,
      periodEndsAt: str(period?.ends_at),
    };
  }
  if (type === "adjustment.created" || type === "adjustment.updated") {
    // A full, approved refund ends the licence that the refunded transaction bought. So does a
    // chargeback, where the buyer's bank took the money back, unless it has been reversed.
    const refunded = data.action === "refund" && data.status === "approved" && data.type === "full";
    const chargedBack = data.action === "chargeback" && data.status !== "reversed";
    if (!refunded && !chargedBack) return null;
    return {
      userId: null,
      customerId: str(data.customer_id),
      subscriptionId: str(data.subscription_id),
      transactionId: str(data.transaction_id),
      status: "refunded",
      periodEndsAt: null,
    };
  }
  return null;
}

/**
 * An event time as fixed-width UTC text with nine fraction digits, so that plain text order is
 * time order, in code and in SQL. The provider sends microseconds, more than a Date keeps.
 * Returns null for text that is not a time.
 */
export function eventInstant(value: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?(Z|[+-]\d{2}:\d{2})$/.exec(
    value,
  );
  if (!match) return null;
  const [, seconds, fraction = "", zone] = match;
  const ms = Date.parse(`${seconds}${zone}`);
  if (Number.isNaN(ms)) return null;
  return `${new Date(ms).toISOString().slice(0, 19)}.${fraction.padEnd(9, "0")}Z`;
}

/** The licence row an event belongs to: its subscription, else its transaction. */
export function licenceSource(change: LicenceChange): string | null {
  return change.subscriptionId ?? change.transactionId;
}

/**
 * The licence row after a change; `current` is the stored row for the same source. Events can
 * arrive out of order, so an event older than the one already applied changes nothing;
 * `occurredAt` must come from `eventInstant`.
 */
export function applyChange(
  current: LicenceRow | null,
  change: LicenceChange,
  userId: string,
  occurredAt: string,
): LicenceRow | null {
  const source = licenceSource(change);
  if (!source) return null;
  if (current && occurredAt < current.event_at) return null;
  return {
    source,
    user_id: current?.user_id ?? userId,
    status: change.status,
    customer_id: change.customerId ?? current?.customer_id ?? null,
    subscription_id: change.subscriptionId ?? current?.subscription_id ?? null,
    transaction_id: change.transactionId ?? current?.transaction_id ?? null,
    period_ends_at:
      change.status === "refunded"
        ? null
        : (change.periodEndsAt ?? current?.period_ends_at ?? null),
    event_at: occurredAt,
  };
}
