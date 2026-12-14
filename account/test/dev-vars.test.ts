import assert from "node:assert/strict";
import { test } from "node:test";
import { devVar } from "../scripts/dev-vars.mjs";

test("local settings read like Wrangler reads .dev.vars", () => {
  const text = [
    "PLAIN=local-webhook-secret",
    'QUOTED="local-webhook-secret"',
    'QUOTED_COMMENT="local-webhook-secret" # local only',
    "PLAIN_COMMENT=local-webhook-secret # local only",
    "EMPTY=",
  ].join("\n");
  for (const name of ["PLAIN", "QUOTED", "QUOTED_COMMENT", "PLAIN_COMMENT"]) {
    assert.equal(devVar(text, name), "local-webhook-secret", name);
  }
  assert.equal(devVar(text, "EMPTY"), "");
  assert.equal(devVar(text, "MISSING"), "");
});
