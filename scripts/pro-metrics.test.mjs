import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

registerHooks({
  resolve: (name, context, next) =>
    name.startsWith("@/")
      ? {
          url: `data:text/javascript,export const siteConfig={},trackEvent=()=>{}`,
          shortCircuit: true,
        }
      : next(name, context),
});
const { channelOf } = await import("../lib/pro-metrics.ts");
const site = "https://animata.design/pro";

test("a tagged link names the channel, whatever the browser says", () => {
  assert.deepEqual(
    channelOf(`${site}?utm_source=Newsletter&utm_campaign=Pro Launch!`, "https://t.co/x"),
    { channel: "newsletter", campaign: "pro-launch-" },
  );
  assert.deepEqual(channelOf(`${site}?ref=producthunt`, ""), {
    channel: "producthunt",
    campaign: null,
  });
});

test("an untagged link counts as the site it is on", () => {
  assert.equal(channelOf(site, "https://www.google.com/")?.channel, "google.com");
});

test("a direct visit, this site and the account app are not a source", () => {
  assert.equal(channelOf(site, ""), null);
  assert.equal(channelOf(site, "https://animata.design/docs"), null);
  assert.equal(channelOf(site, "https://account.animata.design/"), null);
});
