import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyChange,
  eventInstant,
  hasAccess,
  licenceChange,
  licenceSource,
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

test("each subscription and each purchase without one is its own licence row", () => {
  const purchase = (data: Record<string, unknown>) =>
    licenceChange(event("transaction.completed", { custom_data: { user_id: "u1" }, ...data }))!;
  assert.equal(licenceSource(purchase({ id: "txn_1" })), "txn_1");
  // A subscription's payment belongs to the subscription's row.
  assert.equal(licenceSource(purchase({ id: "txn_2", subscription_id: "sub_1" })), "sub_1");
  const update = licenceChange(
    event("subscription.canceled", { id: "sub_1", status: "canceled" }),
  )!;
  assert.equal(licenceSource(update), "sub_1");
  // So a subscription ending changes only its own row, never a row bought another way.
  const outright = applyChange(
    null,
    purchase({ id: "txn_1" }),
    "u1",
    eventInstant("2026-12-14T10:00:00Z")!,
  )!;
  const ended = applyChange(null, update, "u1", eventInstant("2026-12-15T10:00:00Z")!)!;
  assert.equal(ended.source, "sub_1");
  assert.ok(hasAccess(outright));
  assert.equal(hasAccess(ended), false);
});
