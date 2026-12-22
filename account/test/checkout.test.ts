import assert from "node:assert/strict";
import { test } from "node:test";
import { createCheckout } from "../src/account/paddle-api.ts";
import { type Env, mayBuy } from "../src/shared/env.ts";

const env = {
  PADDLE_ENV: "sandbox",
  PADDLE_API_KEY: "key",
  PADDLE_PRICE_ID: "pri_1",
  PAY_ORIGIN: "https://pay.animata.design",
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
      : { id: "txn_1", checkout: { url: "https://pay.animata.design/?_ptxn=txn_1" } },
  );
  const url = await createCheckout(env, { id: "u1", email: "a@b.co" }, null);
  assert.equal(url, "https://pay.animata.design/?_ptxn=txn_1");
  assert.ok(calls[0].url.startsWith("https://sandbox-api.paddle.com/customers?email=a%40b.co"));
  const tx = calls[1].body as Record<string, unknown>;
  assert.deepEqual(tx.custom_data, { user_id: "u1" });
  assert.equal(tx.customer_id, "ctm_9");
  assert.deepEqual(tx.items, [{ price_id: "pri_1", quantity: 1 }]);
  assert.equal(tx.discount_id, undefined);
});

test("checkout applies the launch discount when one is set", async () => {
  const calls = stubFetch(() => ({
    id: "txn_1",
    checkout: { url: "https://pay.animata.design/?_ptxn=txn_1" },
  }));
  await createCheckout({ ...env, PADDLE_DISCOUNT_ID: "dsc_1" }, { id: "u1", email: "a@b.co" }, "c");
  assert.equal((calls[0].body as Record<string, unknown>).discount_id, "dsc_1");
});

test("in sandbox only listed testers may buy; live payments are open to everyone", () => {
  const sandbox = { PADDLE_ENV: "sandbox", SANDBOX_BUYERS: " Tester@Example.com, b@c.co" } as const;
  assert.equal(mayBuy(sandbox, "tester@example.com"), true);
  assert.equal(mayBuy(sandbox, "b@c.co"), true);
  assert.equal(mayBuy(sandbox, "someone@else.co"), false);
  assert.equal(mayBuy({ PADDLE_ENV: "sandbox" }, "tester@example.com"), false);
  assert.equal(mayBuy({ PADDLE_ENV: "sandbox", SANDBOX_BUYERS: "" }, ""), false);
  assert.equal(mayBuy({ PADDLE_ENV: "production" }, "someone@else.co"), true);
});

test("checkout refuses to send the browser anywhere but the checkout page", async () => {
  stubFetch(() => ({ id: "txn_1", checkout: { url: "https://evil.example/?_ptxn=txn_1" } }));
  await assert.rejects(
    createCheckout(env, { id: "u1", email: "a@b.co" }, "ctm_1"),
    /not the checkout page/,
  );
});
