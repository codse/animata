// Local end-to-end run: sign in, buy (signed webhook), create token, install through the gate,
// read source, revoke, refund, sign out. Start `pnpm dev > /tmp/acct.log` and `pnpm dev:gate`,
// seed local storage (see README), then: node --experimental-strip-types scripts/e2e-local.mjs
// It deletes all local account data first.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { devVar as readDevVar } from "./dev-vars.mjs";

// The webhook secret the local app was started with, from .dev.vars.
const devVars = (() => {
  try {
    return readFileSync(new URL("../.dev.vars", import.meta.url), "utf8");
  } catch {
    return "";
  }
})();
// Values as Wrangler reads them: Node's dotenv parser handles quotes and inline comments alike.
const devVar = (name) => readDevVar(devVars, name);
const WEBHOOK_SECRET = devVar("PADDLE_WEBHOOK_SECRET");
if (!WEBHOOK_SECRET || !devVar("PADDLE_CLIENT_TOKEN") || !devVar("PADDLE_PRODUCT_ID")) {
  console.error(
    "Set PADDLE_WEBHOOK_SECRET, PADDLE_CLIENT_TOKEN and PADDLE_PRODUCT_ID in .dev.vars (see .dev.vars.example), then restart pnpm dev.",
  );
  process.exit(1);
}

const A = "http://localhost:8787",
  G = "http://localhost:8788",
  SITE = "http://localhost:3000";
const jar = new Map();
const cookieHeader = () => [...jar].map(([k, v]) => `${k}=${v}`).join("; ");
function keep(res) {
  for (const c of res.headers.getSetCookie()) {
    const [kv] = c.split(";");
    const i = kv.indexOf("=");
    const k = kv.slice(0, i),
      v = kv.slice(i + 1);
    if (/Max-Age=0/i.test(c) || v === "") jar.delete(k);
    else jar.set(k, v);
  }
}
async function req(url, init = {}) {
  const res = await fetch(url, {
    redirect: "manual",
    ...init,
    headers: { cookie: cookieHeader(), ...(init.headers || {}) },
  });
  keep(res);
  return res;
}
const form = (o) => new URLSearchParams(o);
const post = (path, body, origin = A) =>
  req(A + path, {
    method: "POST",
    body: form(body),
    headers: { origin, "content-type": "application/x-www-form-urlencoded" },
  });
let ok = 0;
const check = (name, cond, extra = "") => {
  if (!cond) {
    console.log("FAIL", name, extra);
    process.exitCode = 1;
  } else {
    ok++;
    console.log("ok  ", name);
  }
};
const d1 = (sql) =>
  JSON.parse(
    // Arguments go straight to the process, with no shell in between.
    execFileSync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "d1",
        "execute",
        "animata-account",
        "--local",
        "--env",
        "local",
        "--json",
        "--command",
        sql,
      ],
      {
        cwd: new URL("..", import.meta.url).pathname,
        env: { ...process.env, WRANGLER_SEND_METRICS: "false" },
        stdio: ["ignore", "pipe", "ignore"],
      },
    ),
  )[0].results;
const { signWebhook } = await import("../src/shared/paddle.ts");
// Every sale here is for the Pro product, unless an event names its own items.
const PRO_ITEMS = [{ price: { product_id: devVar("PADDLE_PRODUCT_ID") }, quantity: 1 }];
async function webhook(evt) {
  evt.data.items ??= PRO_ITEMS;
  const body = JSON.stringify(evt);
  return req(`${A}/api/paddle`, {
    method: "POST",
    body,
    headers: {
      "paddle-signature": await signWebhook(body, WEBHOOK_SECRET, Math.floor(Date.now() / 1000)),
      "content-type": "application/json",
    },
  });
}

// Every event time is an offset from one start time, so slow requests can't reorder them.
const start = Date.now();
const at = (ms) => new Date(start + ms).toISOString();

d1(
  `delete from paid_twice; delete from pro_use; delete from licence; delete from payment_event; delete from pro_token; delete from token_rate; delete from refund; delete from session; delete from account; delete from verification; delete from "user"`,
);
{
  const direct = await req(`${A}/api/auth/sign-in/magic-link`, {
    method: "POST",
    body: JSON.stringify({ email: "direct@example.com" }),
    headers: { origin: A, "content-type": "application/json" },
  });
  check("sign-in can't skip the email limits", direct.status === 404, String(direct.status));
}
let r = await req(`${A}/`);
let t = await r.text();
check("signed-out page offers email sign-in", t.includes("Email me a sign-in link"));
check(
  "security headers",
  r.headers.get("content-security-policy")?.includes("frame-ancestors 'none'") &&
    r.headers.get("x-frame-options") === "DENY",
);
r = await post("/sign-in/email", { email: "tester@example.com" }, "https://evil.example");
check("cross-site form post refused", r.status === 403);
r = await post("/sign-in/email", { email: "tester@example" });
t = await r.text();
check(
  "unfinished address kept in the field with a reason",
  r.status === 400 && t.includes("looks unfinished") && t.includes('value="tester@example"'),
);
r = await req(`${A}/sign-in/sent`);
check("no sent page before a link was asked for", r.status === 303);
r = await post("/sign-in/email", { email: "tester@example.com" });
check(
  "sending redirects, so a reload sends nothing",
  r.status === 303 && r.headers.get("location") === "/sign-in/sent",
);
r = await req(`${A}/sign-in/sent`);
t = await r.text();
check(
  "sign-in link sent",
  t.includes("Check your email") && t.includes("tester@example.com") && t.includes("10 minutes"),
  t.slice(0, 200),
);
await post("/sign-in/email", { email: "tester@example.com" });
t = await (await req(`${A}/sign-in/sent`)).text();
check("asking again says so", t.includes("Sent again"));
check("no inline styles on account pages", !/\sstyle=/.test(t));
await new Promise((s) => setTimeout(s, 500));
const link = [
  ...readFileSync(process.env.ACCOUNT_LOG ?? "/tmp/acct.log", "utf8").matchAll(
    /sign-in link for tester@example.com: (\S+)/g,
  ),
].pop()?.[1];
check("link logged in dev", !!link);
r = await req(link);
check(
  "link verifies and redirects",
  r.status === 302 || r.status === 303 || r.status === 307,
  String(r.status),
);
check(
  "session cookie set, host-only",
  r.headers
    .getSetCookie()
    .some(
      (c) => c.startsWith("animata.session_token=") && !/Domain=/i.test(c) && /HttpOnly/i.test(c),
    ),
);
r = await req(`${A}/`);
t = await r.text();
check(
  "signed in, no Pro yet",
  t.includes("tester@example.com") &&
    // Without a price in .dev.vars, checkout is closed.
    (t.includes("have Animata Pro yet") || t.includes("on sale yet")),
);
check(
  "hint cookie set",
  r.headers.getSetCookie().some((c) => c.startsWith("animata_signed_in=1")),
);
check(
  "the sent link is forgotten once signed in",
  r.headers.getSetCookie().some((c) => c.startsWith("animata_link=;")),
);
{
  // The same link a second time, signed out, right away and as if it had been sent long ago.
  const old = new URL(link);
  const back = async () => {
    const res = await fetch(old, { redirect: "manual" });
    return (await fetch(res.headers.get("location"))).text();
  };
  check("used link says so", (await back()).includes("already used"));
  old.searchParams.set("errorCallbackURL", `${A}/?sent=1700000000000`);
  check("old link says it ran out", (await back()).includes("has run out"));
  let last;
  for (let i = 0; i < 6; i++) last = await post("/sign-in/email", { email: "often@example.com" });
  check(
    "sixth link in an hour refused",
    last.status === 429 && (await last.text()).includes("limit for an hour"),
  );
}
r = await post("/tokens", { name: "x", expires: "never" });
check("no tokens without Pro", r.status === 303);
const user = d1(`select id from "user" where email='tester@example.com'`)[0].id;
r = await webhook({
  event_id: "evt_bad",
  event_type: "transaction.completed",
  occurred_at: at(0),
  data: {},
});
const body = JSON.stringify({ event_id: "x" });
r = await req(`${A}/api/paddle`, {
  method: "POST",
  body,
  headers: { "paddle-signature": "ts=1;h1=00" },
});
check("unsigned webhook refused", r.status === 401);
const paid = async (id) => (await (await req(`${A}/checkout/status?for=${id}`)).json()).pro;
check("payment still awaited", (await paid(user)) === false);
r = await fetch(`${A}/checkout/status?for=${user}`, { redirect: "manual" });
check("payment status needs a sign-in", r.status === 303);
await webhook({
  event_id: "evt_other",
  event_type: "transaction.completed",
  occurred_at: at(0),
  data: {
    id: "txn_other_product",
    custom_data: { user_id: user },
    items: [{ price: { product_id: "pro_other" }, quantity: 1 }],
  },
});
check("paying for another product doesn't unlock Pro", (await paid(user)) === false);
const done = {
  event_id: "evt_1",
  event_type: "transaction.completed",
  occurred_at: at(0),
  data: {
    id: "txn_1",
    customer_id: "ctm_1",
    subscription_id: null,
    custom_data: { user_id: user },
  },
};
r = await webhook(done);
check("purchase webhook applied", r.status === 200 && (await r.text()) === "ok");
r = await webhook(done);
check("same event applied once", (await r.text()) === "already applied");
check("payment confirmed to its buyer", (await paid(user)) === true);
check("payment not confirmed for another account", (await paid("someone-else")) === false);
r = await req(`${A}/`);
t = await r.text();
check("Pro active on account page", t.includes("Animata Pro") && t.includes("Create token"));
r = await post("/tokens", { name: "MacBook <b>", expires: "90" });
t = await r.text();
const token = /anp_[0-9A-Za-z]{40}/.exec(t)?.[0];
check(
  "token shown once, name escaped",
  !!token &&
    t.includes("MacBook &lt;b&gt;") &&
    !t.includes("<b>") &&
    r.headers.get("cache-control") === "no-store",
);
check(
  "only the hash is stored",
  d1(`select count(*) n from pro_token where hash='${token}' or hint='${token}'`)[0].n === 0,
);
r = await fetch(`${G}/pro/r/background-aurora.json`, {
  headers: { authorization: `Bearer ${token}` },
});
t = await r.text();
check(
  "gate serves item with token",
  r.status === 200 &&
    JSON.parse(t).files?.length > 0 &&
    r.headers.get("cache-control") === "private, no-store",
);
r = await fetch(`${G}/pro/r/..%2Fsecret.json`, { headers: { authorization: `Bearer ${token}` } });
check("bad item name refused", r.status === 404);
r = await fetch(`${G}/pro/r/background-aurora.json`, {
  headers: { authorization: `Bearer anp_${"A".repeat(40)}` },
});
check("unknown token refused", r.status === 401);
r = await fetch(`${G}/pro/r/background-aurora.json`, {
  method: "POST",
  headers: { authorization: `Bearer ${token}` },
});
check("gate refuses POST", r.status === 405);
await new Promise((s) => setTimeout(s, 500));
check(
  "last used recorded",
  !!d1(`select last_used_at from pro_token where hint='${token.slice(-4)}'`)[0].last_used_at,
);
r = await req(`${A}/api/source/background-aurora`, { headers: { origin: SITE } });
t = await r.text();
check(
  "source for site with cookie",
  r.status === 200 &&
    r.headers.get("access-control-allow-origin") === SITE &&
    JSON.parse(t).files[0].content.length > 0,
);
r = await req(`${A}/api/source/background-aurora`, {
  headers: { origin: "https://evil.example" },
});
check(
  "source refused for other origins",
  r.status === 403 && !r.headers.get("access-control-allow-origin"),
);
r = await fetch(`${A}/api/source/background-aurora`, { headers: { origin: SITE } });
check("source refused signed out", r.status === 401);
{
  const uses = d1(`select item, via, count from pro_use where user_id='${user}' order by via`);
  check(
    "installs and opened source are recorded for the account",
    uses.length === 2 && uses.every((u) => u.item === "background-aurora" && u.count === 1),
    JSON.stringify(uses),
  );
}
const id = d1(`select id from pro_token where hint='${token.slice(-4)}'`)[0].id;
r = await req(`${A}/tokens/${id}/revoke`);
t = await r.text();
check("revoke asks first", t.includes("Revoke token"));
r = await post(`/tokens/${id}/revoke`, {});
check("revoked", r.status === 303);
r = await fetch(`${G}/pro/r/background-aurora.json`, {
  headers: { authorization: `Bearer ${token}` },
});
check("revoked token refused", r.status === 401);
r = await post("/tokens", { name: "Agent", expires: "never" });
const token2 = /anp_[0-9A-Za-z]{40}/.exec(await r.text())?.[0];
r = await webhook({
  event_id: "evt_2",
  event_type: "adjustment.updated",
  occurred_at: at(1000),
  data: {
    action: "refund",
    status: "approved",
    type: "full",
    transaction_id: "txn_1",
    customer_id: "ctm_1",
  },
});
r = await fetch(`${G}/pro/r/background-aurora.json`, {
  headers: { authorization: `Bearer ${token2}` },
});
check("refund ends access", r.status === 403);
r = await req(`${A}/api/source/background-aurora`, { headers: { origin: SITE } });
check("refund hides source", r.status === 403);
// A second purchase whose refund is delivered before the purchase itself.
r = await webhook({
  event_id: "evt_4",
  event_type: "adjustment.updated",
  occurred_at: at(3000),
  data: { action: "refund", status: "approved", type: "full", transaction_id: "txn_2" },
});
check("early refund kept", r.status === 200);
r = await webhook({
  event_id: "evt_3",
  event_type: "transaction.completed",
  occurred_at: at(2000),
  data: { id: "txn_2", customer_id: "ctm_1", custom_data: { user_id: user } },
});
r = await fetch(`${G}/pro/r/background-aurora.json`, {
  headers: { authorization: `Bearer ${token2}` },
});
check("refund that came first still ends access", r.status === 403);
{
  const [row] = d1(`select status from licence where source='txn_2'`);
  check("early refund ended txn_2", row?.status === "refunded");
}
// A purchase and its refund delivered at the same moment.
const [p5, r5] = await Promise.all([
  webhook({
    event_id: "evt_5",
    event_type: "transaction.completed",
    occurred_at: at(4000),
    data: { id: "txn_3", customer_id: "ctm_1", custom_data: { user_id: user } },
  }),
  webhook({
    event_id: "evt_6",
    event_type: "adjustment.updated",
    occurred_at: at(5000),
    data: { action: "refund", status: "approved", type: "full", transaction_id: "txn_3" },
  }),
]);
r = await fetch(`${G}/pro/r/background-aurora.json`, {
  headers: { authorization: `Bearer ${token2}` },
});
check(
  "purchase and refund at once leave no access",
  p5.status === 200 && r5.status === 200 && r.status === 403,
);
{
  const [row] = d1(`select status from licence where source='txn_3'`);
  check("concurrent refund ended txn_3", row?.status === "refunded");
}
// Refund, then the subscription's update, then the purchase itself, each older than the last.
const gate = () =>
  fetch(`${G}/pro/r/background-aurora.json`, {
    headers: { authorization: `Bearer ${token2}` },
  });
await webhook({
  event_id: "evt_7",
  event_type: "adjustment.updated",
  occurred_at: at(8000),
  data: {
    action: "refund",
    status: "approved",
    type: "full",
    transaction_id: "txn_4",
    subscription_id: "sub_4",
  },
});
await webhook({
  event_id: "evt_8",
  event_type: "subscription.updated",
  occurred_at: at(7000),
  data: { id: "sub_4", status: "active", custom_data: { user_id: user } },
});
await webhook({
  event_id: "evt_9",
  event_type: "transaction.completed",
  occurred_at: at(6000),
  data: { id: "txn_4", subscription_id: "sub_4", custom_data: { user_id: user } },
});
check("refunded subscription stays ended in any order", (await gate()).status === 403);
// A new purchase, then a refund of some other transaction: the new purchase keeps access.
await webhook({
  event_id: "evt_10",
  event_type: "transaction.completed",
  occurred_at: at(9000),
  data: { id: "txn_5", custom_data: { user_id: user } },
});
check("a new purchase restores access", (await gate()).status === 200);
await webhook({
  event_id: "evt_11",
  event_type: "adjustment.updated",
  occurred_at: at(10000),
  data: { action: "refund", status: "approved", type: "full", transaction_id: "txn_other" },
});
check("a refund of another purchase leaves it alone", (await gate()).status === 200);
// An unrelated subscription goes active, then ends: the outright purchase keeps access.
for (const [n, status] of [
  [12, "active"],
  [13, "canceled"],
]) {
  await webhook({
    event_id: `evt_${n}`,
    event_type: `subscription.${status}`,
    occurred_at: at(n * 1000),
    data: { id: "sub_x", status, custom_data: { user_id: user } },
  });
}
check("an unrelated subscription can't end a purchase", (await gate()).status === 200);
// A live subscription, then an older refund of the purchase: the subscription keeps access.
await webhook({
  event_id: "evt_14",
  event_type: "subscription.updated",
  occurred_at: at(14000),
  data: { id: "sub_y", status: "active", custom_data: { user_id: user } },
});
await webhook({
  event_id: "evt_15",
  event_type: "adjustment.updated",
  occurred_at: at(13500),
  data: { action: "refund", status: "approved", type: "full", transaction_id: "txn_5" },
});
check(
  "a live subscription keeps access when a purchase is refunded",
  (await gate()).status === 200,
);
await webhook({
  event_id: "evt_16",
  event_type: "subscription.canceled",
  occurred_at: at(15000),
  data: { id: "sub_y", status: "canceled", custom_data: { user_id: user } },
});
check("access ends when nothing pays for it", (await gate()).status === 403);
r = await post("/sign-out", {});
check(
  "sign out clears hint",
  r.headers.getSetCookie().some((c) => c.startsWith("animata_signed_in=;")),
);
r = await req(`${A}/`);
t = await r.text();
check("signed out after sign out", t.includes("Sign in to Animata"));
r = await fetch("http://127.0.0.1:8787/?_ptxn=txn_1", { redirect: "manual" });
check(
  "old checkout host sends a started checkout to /pro",
  r.status === 302 && r.headers.get("location") === `${SITE}/pro?_ptxn=txn_1`,
);
r = await fetch("http://127.0.0.1:8787/api/source/background-aurora", { redirect: "manual" });
check("old checkout host has no account routes", r.headers.get("location") === `${SITE}/pro`);
r = await fetch(`${A}/api/checkout`);
check(
  "only the site can read the checkout settings",
  r.headers.get("access-control-allow-origin") === SITE && !!(await r.json()).token,
);
// Checkout is closed while the local app has no price or payment key.
const checkoutOpen = !!(devVar("PADDLE_PRICE_ID") && devVar("PADDLE_API_KEY"));
r = await post("/checkout", {}, SITE);
check(
  "Get Pro, signed out, goes to sign in",
  r.status === 303 && (jar.get("animata_buying") === "1") === checkoutOpen,
  `status ${r.status}`,
);
r = await req(`${A}/`);
check(
  "the sign-in page says when checkout follows",
  (await r.text()).includes("Checkout opens right") === checkoutOpen,
);
jar.set("animata_buying", "1");
r = await req(`${A}/?checkout=done`);
check("coming back from paying forgets the checkout", !jar.has("animata_buying"));
await post("/checkout", {}, SITE);
r = await post("/sign-out", {});
check("signing out forgets the checkout", !jar.has("animata_buying"), `status ${r.status}`);
r = await post("/checkout", {}, "https://evil.example");
check("another site can't start a checkout", r.status === 403, `status ${r.status}`);
r = await post("/tokens", {}, SITE);
check("the site can't post anything else", r.status === 403, `status ${r.status}`);
console.log(`${ok} checks passed`);
