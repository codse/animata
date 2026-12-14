import assert from "node:assert/strict";
import { test } from "node:test";
import { bearerToken, looksLikeToken, newToken, sha256Hex } from "../src/shared/token.ts";

test("tokens are prefixed, 44 characters, base62 and unique", () => {
  const seen = new Set<string>();
  for (let i = 0; i < 2000; i++) {
    const token = newToken();
    assert.ok(looksLikeToken(token), token);
    assert.equal(token.length, 44);
    seen.add(token);
  }
  assert.equal(seen.size, 2000);
});

test("hash is hex SHA-256 and differs from the token", async () => {
  assert.equal(
    await sha256Hex("abc"),
    "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  );
  const token = newToken();
  assert.notEqual(await sha256Hex(token), token);
});

test("bearer header parsing accepts only well-formed tokens", () => {
  const token = newToken();
  assert.equal(bearerToken(`Bearer ${token}`), token);
  assert.equal(bearerToken(`bearer ${token} `), token);
  assert.equal(bearerToken(token), null);
  // An unexpanded placeholder, as when the env variable is missing.
  // biome-ignore lint/suspicious/noTemplateCurlyInString: the literal placeholder is the test input
  assert.equal(bearerToken("Bearer ${ANIMATA_PRO_TOKEN}"), null);
  assert.equal(bearerToken(`Bearer ${token}x`), null);
  assert.equal(bearerToken(null), null);
});
