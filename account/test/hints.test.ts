import assert from "node:assert/strict";
import { test } from "node:test";
import { proHint, signedInHint } from "../src/account/hints.ts";

const live = {
  ACCOUNT_ORIGIN: "https://account.animata.design",
  HINT_COOKIE_DOMAIN: ".animata.design",
};

test("the Pro hint reaches the site and goes away again", () => {
  assert.equal(
    proHint(live, true),
    "animata_pro=1; Path=/; SameSite=Lax; Max-Age=2592000; Domain=.animata.design; Secure",
  );
  assert.match(proHint(live, false), /^animata_pro=; .*Max-Age=0; Domain=\.animata\.design/);
});

test("the two hints are cookies of their own", () => {
  assert.match(signedInHint(live, true), /^animata_signed_in=1;/);
});

test("local dev sets them on its own host, without Secure", () => {
  const local = { ACCOUNT_ORIGIN: "http://localhost:8787", HINT_COOKIE_DOMAIN: "" };
  assert.doesNotMatch(proHint(local, true), /Domain|Secure/);
});
