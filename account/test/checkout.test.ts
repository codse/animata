import assert from "node:assert/strict";
import { test } from "node:test";
import { createCheckout } from "../src/account/paddle-api.ts";
import { type Env, mayBuy, mayStartCheckout } from "../src/shared/env.ts";
import { proFrom } from "../src/shared/pro-from.ts";

const env = {
  PADDLE_ENV: "sandbox",
  PADDLE_API_KEY: "key",
  PADDLE_PRICE_ID: "pri_1",
  PADDLE_PRODUCT_ID: "pro_1",
  SITE_ORIGIN: "https://animata.design",
} as Env;

function stubFetch(handler: (url: string, init: RequestInit) => unknown) {
  const calls: { url: string; body: unknown }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, body: init.body ? JSON.parse(String(init.body)) : null });
    return Response.json({ data: handler(url, init) });
  }) as typeof fetch;
  return calls;
}

test("checkout carries the user id, reuses the customer and returns our checkout page", async () => {
  const calls = stubFetch((url) =>
    url.includes("/customers?email=")
      ? [{ id: "ctm_9" }]
      : url.includes("/transactions?")
        ? []
        : { id: "txn_1", checkout: { url: "https://animata.design/pro?_ptxn=txn_1" } },
  );
  const from = {
    component: "background-aurora",
    channel: "x.com",
    campaign: null,
    placement: "pricing",
    ad: "gallery_pro",
  };
  const url = await createCheckout(env, { id: "u1", email: "a@b.co" }, null, from);
  assert.equal(url, "https://animata.design/pro?_ptxn=txn_1");
  assert.ok(calls[0].url.startsWith("https://sandbox-api.paddle.com/customers?email=a%40b.co"));
  const tx = calls[2].body as Record<string, unknown>;
  assert.deepEqual(tx.custom_data, { user_id: "u1", from });
  assert.equal(tx.customer_id, "ctm_9");
  assert.deepEqual(tx.items, [{ price_id: "pri_1", quantity: 1 }]);
});

test("in sandbox only listed testers may buy; live payments are open to everyone", () => {
  const sandbox = { PADDLE_ENV: "sandbox", SANDBOX_BUYERS: " Tester@Example.com, b@c.co" } as const;
  const as = (email: string, emailVerified = true) => ({ email, emailVerified });
  assert.equal(mayBuy(sandbox, as("tester@example.com")), true);
  assert.equal(mayBuy(sandbox, as("b@c.co")), true);
  assert.equal(mayBuy(sandbox, as("someone@else.co")), false);
  assert.equal(mayBuy(sandbox, as("tester@example.com", false)), false);
  assert.equal(mayBuy({ PADDLE_ENV: "sandbox" }, as("tester@example.com")), false);
  assert.equal(mayBuy({ PADDLE_ENV: "sandbox", SANDBOX_BUYERS: "" }, as("")), false);
  assert.equal(mayBuy({ PADDLE_ENV: "production" }, as("someone@else.co", false)), true);
});

test("starting a checkout needs a confirmed email, with live payments too", () => {
  const live = { PADDLE_ENV: "production" } as const;
  assert.equal(mayStartCheckout(live, { email: "a@b.co", emailVerified: true }), true);
  assert.equal(mayStartCheckout(live, { email: "a@b.co", emailVerified: false }), false);
});

test("checkout refuses to send the browser anywhere but the checkout page", async () => {
  for (const page of ["https://evil.example/pro", "https://animata.design/docs"]) {
    stubFetch((address) =>
      address.includes("?customer_id")
        ? []
        : { id: "txn_1", checkout: { url: `${page}?_ptxn=txn_1` } },
    );
    await assert.rejects(
      createCheckout(env, { id: "u1", email: "a@b.co" }, "ctm_1", proFrom(null)),
      /not the checkout page/,
    );
  }
});

const earlier = (over: object = {}) => ({
  id: "txn_old",
  status: "ready",
  custom_data: { user_id: "u1" },
  items: [{ price: { id: "pri_1", product_id: "pro_1" }, quantity: 1 }],
  checkout: { url: "https://animata.design/pro?_ptxn=txn_old" },
  ...over,
});

async function checkoutAfter(transactions: object[], settled?: Set<string>) {
  stubFetch((url) =>
    url.includes("/transactions?")
      ? transactions
      : { id: "txn_new", checkout: { url: "https://animata.design/pro?_ptxn=txn_new" } },
  );
  const url = await createCheckout(
    env,
    { id: "u1", email: "a@b.co" },
    "ctm_1",
    proFrom(null),
    settled,
  );
  return url && new URL(url).searchParams.get("_ptxn");
}

test("an unpaid checkout is opened again instead of a second one", async () => {
  assert.equal(await checkoutAfter([earlier()]), "txn_old");
  assert.equal(await checkoutAfter([earlier({ status: "draft" })]), "txn_old");
});

test("another account, an old price, changed items or another product start a new checkout", async () => {
  const item = { price: { id: "pri_1", product_id: "pro_1" }, quantity: 1 };
  for (const over of [
    { custom_data: { user_id: "u2" } },
    { custom_data: null },
    { items: [{ price: { id: "pri_0", product_id: "pro_1" }, quantity: 1 }] },
    { items: [item, { price: { id: "pri_2", product_id: "pro_2" }, quantity: 1 }] },
    { items: [{ price: { id: "pri_2", product_id: "pro_2" }, quantity: 1 }], status: "completed" },
  ])
    assert.equal(await checkoutAfter([earlier(over)]), "txn_new");
});

test("nobody who has paid gets another checkout while the payment event is on its way", async () => {
  for (const status of ["paid", "completed"]) {
    assert.equal(await checkoutAfter([earlier({ status })]), null);
    assert.equal(await checkoutAfter([earlier({ id: "txn_2" }), earlier({ status })]), null);
  }
  // Refunded since: they may buy again.
  assert.equal(
    await checkoutAfter([earlier({ status: "completed" })], new Set(["txn_old"])),
    "txn_new",
  );
});
