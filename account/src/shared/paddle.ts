/** Payment provider webhook signatures: `Paddle-Signature: ts=<unix>;h1=<hex hmac>`. */

const encoder = new TextEncoder();

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  const pairs = /^(?:[0-9a-f]{2})+$/i.test(hex) ? hex.match(/../g) : null;
  return pairs ? Uint8Array.from(pairs.map((pair) => Number.parseInt(pair, 16))) : null;
}

/**
 * True when the signature header matches the raw body, signed with the webhook secret within
 * `toleranceSeconds` of `nowSeconds`. Uses the platform's constant-time HMAC verify.
 */
export async function verifyWebhookSignature(
  rawBody: string,
  header: string | null,
  secret: string,
  nowSeconds: number,
  toleranceSeconds = 300,
): Promise<boolean> {
  if (!header || !secret) return false;
  const parts = new Map<string, string[]>();
  for (const piece of header.split(";")) {
    const [key, ...rest] = piece.split("=");
    if (!key || rest.length === 0) continue;
    const values = parts.get(key.trim());
    if (values) values.push(rest.join("=").trim());
    else parts.set(key.trim(), [rest.join("=").trim()]);
  }
  const ts = parts.get("ts")?.[0];
  if (!ts || !/^\d+$/.test(ts)) return false;
  if (Math.abs(nowSeconds - Number(ts)) > toleranceSeconds) return false;
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  const signed = encoder.encode(`${ts}:${rawBody}`);
  for (const h1 of parts.get("h1") ?? []) {
    const signature = hexToBytes(h1);
    if (signature && (await crypto.subtle.verify("HMAC", key, signature, signed))) return true;
  }
  return false;
}

/** Signs a body the way the payment provider does; used by tests and the local webhook tool. */
export async function signWebhook(rawBody: string, secret: string, ts: number): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = new Uint8Array(
    await crypto.subtle.sign("HMAC", key, encoder.encode(`${ts}:${rawBody}`)),
  );
  return `ts=${ts};h1=${[...mac].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
