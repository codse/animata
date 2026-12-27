import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { reportPaidTwice } from "../src/account/paid-twice.ts";
import { handlePaymentWebhook } from "../src/account/webhook.ts";
import type { Env } from "../src/shared/env.ts";
import { signWebhook } from "../src/shared/paddle.ts";

const SECRET = "test-secret";
const PRO = [{ price: { id: "pri_1", product_id: "pro_1" }, quantity: 1 }];
const OTHER = [{ price: { id: "pri_2", product_id: "pro_2" }, quantity: 1 }];
const MIGRATIONS = new URL("../migrations/", import.meta.url);

/** The part of D1 the webhook uses, on an in-memory SQLite database with the real migrations. */
function fakeD1(sqlite: DatabaseSync) {
  const prepare = (sql: string, args: (string | null)[] = []) => ({
    bind: (...values: (string | null)[]) => prepare(sql, values),
    all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    run: () => sqlite.prepare(sql).run(...args),
  });
  return {
    prepare,
    batch: async (statements: { run: () => unknown }[]) => {
      sqlite.exec("begin");
      try {
        for (const statement of statements) statement.run();
        sqlite.exec("commit");
      } catch (error) {
        sqlite.exec("rollback");
        throw error;
      }
    },
  };
}

function setUp(user: { email: string; emailVerified: boolean }, vars: Partial<Env> = {}) {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync(MIGRATIONS).sort())
    sqlite.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  sqlite
    .prepare(`insert into "user" values ('u1', 'Test', ?, ?, null, '2026-12-01', '2026-12-01')`)
    .run(user.email, user.emailVerified ? 1 : 0);
  const env = {
    DB: fakeD1(sqlite),
    PADDLE_ENV: "sandbox",
    PADDLE_WEBHOOK_SECRET: SECRET,
    PADDLE_PRODUCT_ID: "pro_1",
    SANDBOX_BUYERS: "tester@example.com",
    ...vars,
  } as unknown as Env;

  const metrics: [string, Record<string, unknown>?][] = [];
  let sent = 0;
  const send = async (event_type: string, data: Record<string, unknown>) => {
    sent += 1;
    const body = JSON.stringify({
      event_id: `evt_${sent}`,
      event_type,
      occurred_at: `2026-12-20T10:00:0${sent}Z`,
      data,
    });
    const signature = await signWebhook(body, SECRET, Math.floor(Date.now() / 1000));
    const response = await handlePaymentWebhook(
      new Request("https://account.test/api/paddle", {
        method: "POST",
        body,
        headers: { "paddle-signature": signature },
      }),
      env,
      new Date(),
      (event, properties) => void metrics.push([event, properties]),
    );
    assert.equal(response.status, 200);
  };
  return {
    env,
    metrics,
    paidTwice: () =>
      sqlite
        .prepare("select transaction_id as id from paid_twice where notified_at is null")
        .all()
        .map((row) => row.id),
    send,
    buy: (id = "txn_1", items = PRO) =>
      send("transaction.completed", {
        id,
        items,
        customer_id: "ctm_1",
        custom_data: { user_id: "u1", from: { component: "background-aurora", channel: "x.com" } },
        details: {
          totals: { subtotal: "7200", earnings: "6500", currency_code: "EUR" },
          payout_totals: {
            subtotal: "7900",
            discount: "0",
            tax: "1000",
            earnings: "7205",
            currency_code: "USD",
          },
        },
      }),
    refund: (id = "txn_1") =>
      send("adjustment.updated", {
        action: "refund",
        status: "approved",
        type: "full",
        customer_id: "ctm_1",
        transaction_id: id,
      }),
    buyOtherProduct: () =>
      send("transaction.completed", { id: "txn_other", customer_id: "ctm_1", custom_data: null }),
    active: () =>
      (
        sqlite.prepare("select count(*) as n from licence where status = 'active'").get() as {
          n: number;
        }
      ).n,
    subscription: (status: string) =>
      send(`subscription.${status}`, {
        id: "sub_1",
        status,
        items: PRO,
        custom_data: { user_id: "u1" },
      }),
    eventCount: () =>
      (sqlite.prepare("select count(*) as n from payment_event").get() as { n: number }).n,
    status: () =>
      (sqlite.prepare("select status from licence").get() as { status: string } | undefined)
        ?.status ?? null,
  };
}

test("a test payment grants Pro to a listed tester only", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const tester = setUp({ email: "tester@example.com", emailVerified: true });
  await tester.buy();
  assert.equal(tester.status(), "active");
  assert.equal(warn.mock.callCount(), 0);

  const stranger = setUp({ email: "someone@else.co", emailVerified: true });
  await stranger.buy();
  assert.equal(stranger.status(), null);
  assert.equal(warn.mock.callCount(), 1);
});

test("a listed email that was never verified gets nothing", async (t) => {
  t.mock.method(console, "warn", () => {});
  const account = setUp({ email: "tester@example.com", emailVerified: false });
  await account.buy();
  assert.equal(account.status(), null);
});

test("a live payment grants Pro to anyone", async () => {
  const account = setUp(
    { email: "someone@else.co", emailVerified: false },
    { PADDLE_ENV: "production", SANDBOX_BUYERS: undefined },
  );
  await account.buy();
  assert.equal(account.status(), "active");
});

test("a tester taken off the list keeps getting updates but can't regain access", async (t) => {
  t.mock.method(console, "warn", () => {});
  const account = setUp({ email: "tester@example.com", emailVerified: true });
  await account.subscription("active");
  account.env.SANDBOX_BUYERS = "";
  await account.subscription("past_due");
  assert.equal(account.status(), "past_due");
  await account.subscription("canceled");
  assert.equal(account.status(), "canceled");
  await account.subscription("active");
  assert.equal(account.status(), "canceled");
});

test("buying another product from the same payment account does not grant Pro", async () => {
  const account = setUp(
    { email: "someone@else.co", emailVerified: true },
    { PADDLE_ENV: "production", SANDBOX_BUYERS: undefined },
  );
  await account.buy();
  assert.equal(account.active(), 1);
  await account.refund();
  assert.equal(account.active(), 0);
  await account.buyOtherProduct();
  assert.equal(account.active(), 0);
});

test("a sale and its refund count once each, and other products never do", async () => {
  const account = setUp(
    { email: "someone@else.co", emailVerified: true },
    { PADDLE_ENV: "production", SANDBOX_BUYERS: undefined },
  );
  await account.buyOtherProduct();
  assert.deepEqual(account.metrics, []);
  await account.buy();
  await account.buy();
  assert.deepEqual(account.metrics, [
    [
      "pro_purchased",
      {
        revenue: 79,
        earnings: 72.05,
        currency: "USD",
        component: "background-aurora",
        channel: "x.com",
        campaign: null,
        placement: null,
        ad: null,
      },
    ],
  ]);
  await account.refund();
  await account.refund();
  assert.deepEqual(
    account.metrics.slice(1).map(([name, properties]) => [name, properties?.days_since_purchase]),
    [["pro_refunded", 0]],
  );
});

const live = { PADDLE_ENV: "production", SANDBOX_BUYERS: undefined } as const;
const buyer = { email: "someone@else.co", emailVerified: true };

test("a payment for another product never grants Pro, even with an account's id on it", async (t) => {
  const warn = t.mock.method(console, "warn", () => {});
  const account = setUp(buyer, live);
  await account.buy("txn_1", OTHER);
  await account.buy("txn_2", []);
  await account.send("subscription.created", {
    id: "sub_1",
    status: "active",
    items: OTHER,
    custom_data: { user_id: "u1" },
  });
  assert.equal(account.status(), null);
  assert.equal(warn.mock.callCount(), 3);
  assert.deepEqual(account.metrics, []);
});

test("a sale waits, unrecorded, while the product is not set", async () => {
  const account = setUp(buyer, { ...live, PADDLE_PRODUCT_ID: undefined });
  await assert.rejects(account.buy(), /PADDLE_PRODUCT_ID/);
  assert.equal(account.status(), null);
  account.env.PADDLE_PRODUCT_ID = "pro_1";
  await account.buy();
  assert.equal(account.status(), "active");
});

test("a second payment is reported, and refunding it keeps Pro", async (t) => {
  t.mock.method(console, "error", () => {});
  const account = setUp(buyer, live);
  await account.buy();
  assert.deepEqual(account.paidTwice(), []);
  await account.buy("txn_2");
  assert.deepEqual(account.paidTwice(), ["txn_2"]);
  await reportPaidTwice(account.env, async () => {
    throw new Error("email is down");
  });
  assert.deepEqual(account.paidTwice(), ["txn_2"], "still owed after a failed email");
  const sent: string[] = [];
  const send = async (id: string) => void sent.push(id);
  await reportPaidTwice(account.env, send);
  await reportPaidTwice(account.env, send);
  assert.deepEqual(sent, ["txn_2"]);
  await account.refund("txn_2");
  assert.equal(account.active(), 1);
});

test("of two payments that arrive together, exactly one is reported", async () => {
  const account = setUp(buyer, live);
  await Promise.all([account.buy("txn_1"), account.buy("txn_2")]);
  assert.equal(account.active(), 2);
  assert.equal(account.paidTwice().length, 1);
});

test("two runs at once send one email, and a run that died is picked up later", async () => {
  const account = setUp(buyer, live);
  await account.buy("txn_1");
  await account.buy("txn_2");
  const sent: string[] = [];
  const at = new Date();
  const stuck = reportPaidTwice(account.env, () => new Promise(() => {}), at);
  void stuck;
  const send = async (id: string) => void sent.push(id);
  await reportPaidTwice(account.env, send, at);
  assert.deepEqual(sent, []);
  await reportPaidTwice(account.env, send, new Date(at.getTime() + 3_600_000));
  assert.deepEqual(sent, ["txn_2"]);
});

test("no refund is asked for once the other purchase was refunded", async () => {
  const account = setUp(buyer, live);
  await account.buy("txn_1");
  await account.buy("txn_2");
  await account.refund("txn_1");
  const sent: string[] = [];
  await reportPaidTwice(account.env, async (id) => void sent.push(id));
  assert.deepEqual(sent, []);
  assert.equal(account.active(), 1);
});

test("a second payment is noted when its subscription arrived first, and a renewal isn't", async () => {
  const account = setUp(buyer, live);
  await account.buy("txn_1");
  const custom_data = { user_id: "u1" };
  await account.send("subscription.created", {
    id: "sub_2",
    status: "active",
    items: PRO,
    customer_id: "ctm_1",
    custom_data,
  });
  const pay = (id: string) =>
    account.send("transaction.completed", {
      id,
      subscription_id: "sub_2",
      items: PRO,
      customer_id: "ctm_1",
      custom_data,
    });
  await pay("txn_2");
  assert.deepEqual(account.paidTwice(), ["txn_2"]);
  await pay("txn_3");
  assert.deepEqual(account.paidTwice(), ["txn_2"]);
});

test("a chargeback ends Pro, and a reversed one doesn't", async () => {
  const chargeback = (status: string) => ({
    action: "chargeback",
    status,
    type: "partial",
    transaction_id: "txn_1",
  });
  const account = setUp(buyer, live);
  await account.buy();
  await account.send("adjustment.updated", chargeback("reversed"));
  assert.equal(account.active(), 1);
  await account.send("adjustment.created", {
    ...chargeback("approved"),
    action: "chargeback_warning",
  });
  assert.equal(account.active(), 1);
  await account.send("adjustment.created", chargeback("approved"));
  assert.equal(account.active(), 0);
});

/** A refund of the transaction's one item, which the provider calls partial whatever its size. */
const itemRefund = (total: string, status = "approved") => ({
  action: "refund",
  status,
  type: "partial",
  items: [{ type: "full", amount: total }],
  totals: { total },
  transaction_id: "txn_1",
});

test("a refund per item ends Pro once the whole payment is returned", async (t) => {
  const account = setUp(buyer, { ...live, PADDLE_API_KEY: "key" });
  let left = "210";
  const asked = t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(url, "https://api.paddle.com/transactions/txn_1");
    return Response.json({ data: { details: { adjusted_totals: { grand_total: left } } } });
  });
  await account.buy();
  await account.send("adjustment.created", itemRefund("210", "pending_approval"));
  assert.equal(asked.mock.callCount(), 0);
  assert.equal(account.active(), 1);

  // Part of the money went back.
  left = "100";
  await account.send("adjustment.updated", itemRefund("110"));
  assert.equal(account.active(), 1);

  // The rest of it did too.
  left = "0";
  await account.send("adjustment.updated", itemRefund("100"));
  assert.equal(account.active(), 0);
  assert.equal(account.status(), "refunded");
  assert.deepEqual(
    account.metrics.map(([name]) => name),
    ["pro_purchased", "pro_refunded"],
  );
});

test("a refund that can't be checked is left for the provider to send again", async (t) => {
  const account = setUp(buyer, { ...live, PADDLE_API_KEY: "key" });
  await account.buy();
  let up = false;
  t.mock.method(globalThis, "fetch", async () =>
    up
      ? Response.json({ data: { details: { adjusted_totals: { grand_total: "0" } } } })
      : Response.json({ error: { detail: "down" } }, { status: 503 }),
  );
  await assert.rejects(account.send("adjustment.updated", itemRefund("210")), /503/);
  assert.equal(account.active(), 1);
  assert.equal(account.eventCount(), 1);
  up = true;
  await account.send("adjustment.updated", itemRefund("210"));
  assert.equal(account.active(), 0);
});
