import assert from "node:assert/strict";
import { test } from "node:test";
import { signWebhook, verifyWebhookSignature } from "../src/shared/paddle.ts";

const secret = "pdl_ntfset_test_secret";
const body = JSON.stringify({ event_id: "evt_1", event_type: "transaction.completed" });

test("accepts a fresh, correctly signed body", async () => {
  const now = 1_800_000_000;
  assert.equal(
    await verifyWebhookSignature(body, await signWebhook(body, secret, now), secret, now + 10),
    true,
  );
});

test("rejects a changed body, a wrong secret, an old timestamp and junk", async () => {
  const now = 1_800_000_000;
  const header = await signWebhook(body, secret, now);
  assert.equal(await verifyWebhookSignature(`${body} `, header, secret, now), false);
  assert.equal(await verifyWebhookSignature(body, header, "other", now), false);
  assert.equal(await verifyWebhookSignature(body, header, secret, now + 301), false);
  assert.equal(await verifyWebhookSignature(body, "ts=abc;h1=zz", secret, now), false);
  assert.equal(await verifyWebhookSignature(body, null, secret, now), false);
  assert.equal(await verifyWebhookSignature(body, header, "", now), false);
});

test("accepts any of several h1 signatures (secret rotation)", async () => {
  const now = 1_800_000_000;
  const good = (await signWebhook(body, secret, now)).split(";")[1];
  assert.equal(await verifyWebhookSignature(body, `ts=${now};h1=00ff;${good}`, secret, now), true);
});
