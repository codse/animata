/** Calls to the payment provider's API, made only by the account Worker with its secret key. */
import type { Env } from "../shared/env.ts";
import type { ProFrom } from "../shared/pro-from.ts";

const base = (env: Env) =>
  env.PADDLE_ENV === "production" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";

async function call<T>(env: Env, path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${base(env)}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${env.PADDLE_API_KEY}`,
      "content-type": "application/json",
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  if (!response.ok) {
    const failed = (await response.json().catch(() => null)) as {
      error?: { detail?: string };
    } | null;
    throw new Error(
      `payment API ${path} failed with ${response.status}: ${failed?.error?.detail ?? "no detail"}`,
    );
  }
  const json = (await response.json().catch(() => null)) as { data?: T } | null;
  if (!json?.data) throw new Error(`payment API ${path} returned no data`);
  return json.data;
}

export const paymentsConfigured = (env: Env) => !!(env.PADDLE_API_KEY && env.PADDLE_PRICE_ID);

/**
 * Starts a checkout for the signed-in user. The user id rides along in custom data and comes
 * back in the signed webhook, which is what activates the licence. `from` (what led to
 * Pro) comes back the same way. Returns the checkout URL
 * (animata.design/pro with the transaction id, which opens the checkout there).
 */
export async function createCheckout(
  env: Env,
  user: { id: string; email: string },
  knownCustomerId: string | null,
  from: ProFrom,
) {
  const customerId = knownCustomerId ?? (await customerFor(env, user.email));
  const transaction = await call<{ id: string; checkout?: { url?: string | null } }>(
    env,
    "/transactions",
    {
      method: "POST",
      body: JSON.stringify({
        items: [{ price_id: env.PADDLE_PRICE_ID, quantity: 1 }],
        custom_data: { user_id: user.id, from },
        customer_id: customerId,
        checkout: { url: `${env.SITE_ORIGIN}/pro` },
      }),
    },
  );
  const url = transaction.checkout?.url;
  if (!url) throw new Error("payment API returned no checkout URL");
  const target = new URL(url);
  // Never send the browser anywhere but our own checkout page.
  if (target.origin !== env.SITE_ORIGIN || target.pathname !== "/pro")
    throw new Error("checkout URL is not the checkout page");
  return target.toString();
}

/** The customer record for an email, created on first checkout. */
async function customerFor(env: Env, email: string): Promise<string> {
  const found = await call<{ id: string }[]>(env, `/customers?email=${encodeURIComponent(email)}`);
  if (found[0]) return found[0].id;
  const created = await call<{ id: string }>(env, "/customers", {
    method: "POST",
    body: JSON.stringify({ email }),
  });
  return created.id;
}

/** A one-time link to the customer's billing portal (invoices, payment method, cancel). */
export async function billingPortalUrl(
  env: Env,
  customerId: string,
  subscriptionId: string | null,
) {
  const session = await call<{ urls: { general: { overview: string } } }>(
    env,
    `/customers/${encodeURIComponent(customerId)}/portal-sessions`,
    {
      method: "POST",
      body: JSON.stringify(subscriptionId ? { subscription_ids: [subscriptionId] } : {}),
    },
  );
  return session.urls.general.overview;
}
