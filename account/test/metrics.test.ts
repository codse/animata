import assert from "node:assert/strict";
import { test } from "node:test";
import { tracker } from "../src/shared/metrics.ts";
import { readProFrom } from "../src/shared/pro-from.ts";

const cookie = (value: unknown) =>
  `other=1; animata_pro_from=${encodeURIComponent(JSON.stringify(value))}`;
const nothing = { component: null, channel: null, campaign: null, placement: null, ad: null };

test("what led to Pro is read from the site's cookie", () => {
  const from = {
    component: "background-aurora",
    channel: "news.ycombinator.com",
    campaign: null,
    placement: "pricing",
    ad: "gallery_pro",
  };
  assert.deepEqual(readProFrom(cookie(from)), from);
});

test("anything that is not a short plain name is dropped", () => {
  assert.deepEqual(readProFrom(null), nothing);
  assert.deepEqual(readProFrom("animata_pro_from=%7Bbroken"), nothing);
  assert.deepEqual(
    readProFrom(
      cookie({ component: "someone@example.com", channel: "<b>", campaign: 5, placement: {} }),
    ),
    nothing,
  );
});

test("an event carries no person, and a failed send reaches nobody", async (t) => {
  t.mock.method(console, "warn", () => {});
  const send = t.mock.method(globalThis, "fetch", async () => {
    throw new Error("offline");
  });
  const waiting: Promise<unknown>[] = [];
  const ctx = { waitUntil: (promise: Promise<unknown>) => void waiting.push(promise) };

  tracker({ PADDLE_ENV: "production" }, ctx)("account_created");
  assert.equal(send.mock.callCount(), 0);

  const track = tracker({ PADDLE_ENV: "production", POSTHOG_KEY: "key" }, ctx);
  track("pro_installed", { component: "background-aurora" });
  track("pro_installed", { component: "background-aurora" });
  await Promise.all(waiting);
  const bodies = send.mock.calls.map((call) =>
    JSON.parse((call.arguments as unknown as [string, { body: string }])[1].body),
  );
  assert.equal(bodies[0].properties.$process_person_profile, false);
  assert.equal(bodies[0].properties.payments, "production");
  assert.notEqual(bodies[0].distinct_id, bodies[1].distinct_id);
});
