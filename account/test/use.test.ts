import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import { handleGate } from "../src/gate/index.ts";
import type { Track } from "../src/shared/metrics.ts";
import { newToken, sha256Hex } from "../src/shared/token.ts";
import { recordUse } from "../src/shared/use.ts";

const MIGRATIONS = new URL("../migrations/", import.meta.url);

/** One member with Pro and a token, on an in-memory database with the real migrations. */
async function setUp() {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync(MIGRATIONS).sort())
    sqlite.exec(readFileSync(new URL(file, MIGRATIONS), "utf8"));
  const token = newToken();
  sqlite.exec(`
    insert into "user" values ('u1', 'Test', 'a@example.com', 1, null, '2026-12-01', '2026-12-01');
    insert into licence (source, user_id, status, event_at, updated_at)
      values ('txn_1', 'u1', 'active', '2026-12-01', '2026-12-01');
    insert into pro_token (id, user_id, name, hash, hint, created_at)
      values ('t1', 'u1', 'Laptop', '${await sha256Hex(token)}', '${token.slice(-4)}', '2026-12-01');
  `);
  const prepare = (sql: string, args: (string | number | null)[] = []) => ({
    bind: (...values: (string | number | null)[]) => prepare(sql, values),
    first: async () => sqlite.prepare(sql).get(...args) ?? null,
    run: async () => sqlite.prepare(sql).run(...args),
  });
  const db = { prepare } as unknown as D1Database;
  const uses = () =>
    sqlite
      .prepare("select item, via, count from pro_use order by item, via")
      .all()
      .map((row) => ({ ...row }));
  return { db, token, uses };
}

const at = (seconds: number) => new Date(Date.parse("2026-12-28T10:00:00Z") + seconds * 1000);

test("asking again within a minute is the same use, later is a new one", async () => {
  const { db, uses } = await setUp();
  const use = { userId: "u1", item: "background-aurora", via: "t1" };
  assert.equal(await recordUse(db, use, at(0)), true);
  assert.equal(await recordUse(db, use, at(2)), false);
  assert.equal(await recordUse(db, use, at(59)), false);
  assert.equal(await recordUse(db, use, at(60)), true);
  assert.deepEqual(uses(), [{ item: "background-aurora", via: "t1", count: 2 }]);
});

test("another item, or another token, is its own use", async () => {
  const { db, uses } = await setUp();
  const use = { userId: "u1", item: "background-aurora", via: "t1" };
  await recordUse(db, use, at(0));
  assert.equal(await recordUse(db, { ...use, via: "site" }, at(1)), true);
  assert.equal(await recordUse(db, { ...use, item: "background-nebula" }, at(1)), true);
  assert.equal(uses().length, 3);
});

test("a failing database never throws, and the use still counts as new", async () => {
  const db = {
    prepare: () => {
      throw new Error("down");
    },
  } as unknown as D1Database;
  assert.equal(await recordUse(db, { userId: "u1", item: "a", via: "t1" }), true);
});

test("one install that asks twice is served twice and counted once", async () => {
  const { db, token, uses } = await setUp();
  const files: Record<string, string> = {
    latest: "r1",
    "releases/r1/r/background-aurora.json": '{"name":"background-aurora"}',
  };
  const env = {
    DB: db,
    PRO: {
      get: async (key: string) => (files[key] ? { text: async () => files[key] } : null),
    } as unknown as R2Bucket,
    ACCOUNT_ORIGIN: "https://account.example",
    TOKEN_HOURLY_LIMIT: "300",
  };
  const events: unknown[] = [];
  const track: Track = (event, properties) => events.push({ event, ...properties });
  const install = () =>
    handleGate(
      new Request("https://example.com/pro/r/background-aurora.json", {
        headers: { authorization: `Bearer ${token}` },
      }),
      env,
      undefined,
      track,
    );
  assert.equal((await install()).status, 200);
  assert.equal((await install()).status, 200);
  assert.deepEqual(uses(), [{ item: "background-aurora", via: "t1", count: 1 }]);
  assert.deepEqual(events, [
    { event: "pro_installed", component: "background-aurora", first_install: true },
  ]);
});
