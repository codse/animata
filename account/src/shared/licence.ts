/** Licence states and how payment events move a licence between them. */

export type LicenceStatus = "active" | "trialing" | "past_due" | "paused" | "canceled" | "refunded";

export type LicenceRow = {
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
    // A full, approved refund ends the licence that the refunded transaction bought.
    if (data.action !== "refund" || data.status !== "approved" || data.type !== "full") return null;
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
 * The licence after a change. Events can arrive out of order, so an event older than the one
 * already applied changes nothing. A licence bought outright stays active when a later event
 * only concerns a different subscription.
 */
export function applyChange(
  current: LicenceRow | null,
  change: LicenceChange,
  userId: string,
  occurredAt: string,
): LicenceRow | null {
  if (current && occurredAt < current.event_at) return null;
  return {
    user_id: userId,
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
