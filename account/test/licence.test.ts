import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyChange,
  eventInstant,
  hasAccess,
  type LicenceRow,
  licenceChange,
  type PaymentEvent,
} from "../src/shared/licence.ts";

const event = (
  event_type: string,
  data: Record<string, unknown>,
  occurred_at = "2026-12-14T10:00:00Z",
): PaymentEvent => ({
  event_id: `evt_${Math.random()}`,
  event_type,
  occurred_at,
  data,
});

test("a completed one-time purchase activates the buyer's licence", () => {
  const change = licenceChange(
    event("transaction.completed", {
      id: "txn_1",
      customer_id: "ctm_1",
      subscription_id: null,
      custom_data: { user_id: "u1" },
    }),
  )!;
  assert.equal(change.userId, "u1");
  const licence = applyChange(null, change, "u1", "2026-12-14T10:00:00Z")!;
  assert.equal(licence.status, "active");
  assert.equal(licence.period_ends_at, null);
  assert.ok(hasAccess(licence));
});

test("subscription states map to access", () => {
  for (const [status, access] of [
    ["active", true],
    ["trialing", true],
    ["past_due", true],
    ["paused", false],
    ["canceled", false],
  ] as const) {
    const change = licenceChange(
      event("subscription.updated", {
        id: "sub_1",
        status,
        customer_id: "ctm_1",
        current_billing_period: { ends_at: "2027-12-14T10:00:00Z" },
      }),
    )!;
    assert.equal(
      hasAccess(applyChange(null, change, "u1", "2026-12-14T10:00:00Z")),
      access,
      status,
    );
  }
});

test("a full approved refund ends the licence; partial or pending refunds do not", () => {
  const active = applyChange(
    null,
    licenceChange(
      event("transaction.completed", {
        id: "txn_1",
        customer_id: "ctm_1",
        custom_data: { user_id: "u1" },
      }),
    )!,
    "u1",
    "2026-12-14T10:00:00Z",
  )!;
  const refund = (status: string, type: string) =>
    licenceChange(
      event("adjustment.updated", {
        action: "refund",
        status,
        type,
        transaction_id: "txn_1",
        customer_id: "ctm_1",
      }),
    );
  assert.equal(refund("pending_approval", "full"), null);
  assert.equal(refund("approved", "partial"), null);
  const refunded = applyChange(active, refund("approved", "full")!, "u1", "2026-12-15T10:00:00Z")!;
  assert.equal(refunded.status, "refunded");
  assert.equal(hasAccess(refunded), false);
});

test("an older event never overrides a newer one", () => {
  const canceled = applyChange(
    null,
    licenceChange(event("subscription.canceled", { id: "sub_1", status: "canceled" }))!,
    "u1",
    "2026-12-20T00:00:00Z",
  )!;
  const stale = licenceChange(event("subscription.updated", { id: "sub_1", status: "active" }))!;
  assert.equal(applyChange(canceled, stale, "u1", "2026-12-19T00:00:00Z"), null);
});

test("unrelated events are ignored", () => {
  assert.equal(licenceChange(event("customer.updated", { id: "ctm_1" })), null);
  assert.equal(
    licenceChange(event("subscription.updated", { id: "sub_1", status: "weird" })),
    null,
  );
});

test("no licence means no access", () => {
  assert.equal(hasAccess(null), false);
  assert.equal(hasAccess(undefined), false);
});

test("event times compare by instant, to the microsecond", () => {
  const a = eventInstant("2026-12-14T10:00:00.000001Z")!;
  const b = eventInstant("2026-12-14T10:00:00.00001Z")!;
  assert.ok(a < b);
  // Same instant written with an offset.
  assert.equal(eventInstant("2026-12-14T11:00:00+01:00"), eventInstant("2026-12-14T10:00:00Z"));
  assert.ok(eventInstant("2026-12-14T09:59:59.9Z")! < eventInstant("2026-12-14T10:00:00Z")!);
  assert.equal(eventInstant("yesterday"), null);
});

test("a subscription event for another subscription never takes access away", () => {
  const outright: LicenceRow = {
    user_id: "u1",
    status: "active",
    customer_id: "ctm_1",
    subscription_id: null,
    transaction_id: "txn_1",
    period_ends_at: null,
    event_at: eventInstant("2026-12-14T10:00:00Z")!,
  };
  const ended = licenceChange(
    event("subscription.canceled", { id: "sub_9", customer_id: "ctm_1", status: "canceled" }),
  )!;
  const later = eventInstant("2026-12-15T10:00:00Z")!;
  assert.equal(applyChange(outright, ended, "u1", later), null);
  // Its own subscription ending does.
  const own = { ...outright, subscription_id: "sub_9", transaction_id: null };
  assert.equal(applyChange(own, ended, "u1", later)?.status, "canceled");
});

test("an unrelated subscription can't take over a licence bought outright", () => {
  const outright: LicenceRow = {
    user_id: "u1",
    status: "active",
    customer_id: "ctm_1",
    subscription_id: null,
    transaction_id: "txn_1",
    period_ends_at: null,
    event_at: eventInstant("2026-12-14T10:00:00Z")!,
  };
  const sub = (status: string) =>
    licenceChange(event(`subscription.${status}`, { id: "sub_x", customer_id: "ctm_1", status }))!;
  // The active update changes nothing, so the cancellation that follows can't match the licence.
  assert.equal(
    applyChange(outright, sub("active"), "u1", eventInstant("2026-12-15T10:00:00Z")!),
    null,
  );
  assert.equal(
    applyChange(outright, sub("canceled"), "u1", eventInstant("2026-12-16T10:00:00Z")!),
    null,
  );
  assert.ok(hasAccess(outright));
});

test("a purchase drops the old subscription, so its refund or end can't revoke the new licence", () => {
  const subscribed: LicenceRow = {
    user_id: "u1",
    status: "canceled",
    customer_id: "ctm_1",
    subscription_id: "sub_old",
    transaction_id: "txn_old",
    period_ends_at: null,
    event_at: eventInstant("2026-12-14T10:00:00Z")!,
  };
  const bought = applyChange(
    subscribed,
    licenceChange(
      event("transaction.completed", { id: "txn_new", custom_data: { user_id: "u1" } }),
    )!,
    "u1",
    eventInstant("2026-12-15T10:00:00Z")!,
  )!;
  assert.equal(bought.subscription_id, null);
  assert.equal(bought.transaction_id, "txn_new");
  const oldEnds = licenceChange(
    event("subscription.canceled", { id: "sub_old", status: "canceled" }),
  )!;
  assert.equal(applyChange(bought, oldEnds, "u1", eventInstant("2026-12-16T10:00:00Z")!), null);
});
