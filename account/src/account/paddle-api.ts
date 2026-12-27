/** Calls to the payment provider's API, made only by the account Worker with its secret key. */
import type { Env } from "../shared/env.ts";
import { isForProduct } from "../shared/licence.ts";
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

export const paymentsConfigured = (env: Env) =>
  !!(env.PADDLE_API_KEY && env.PADDLE_PRICE_ID && env.PADDLE_PRODUCT_ID);

type Transaction = {
  id: string;
  status: string;
  custom_data?: { user_id?: unknown } | null;
  items?: { price?: { id?: string; product_id?: string } | null; quantity?: number }[];
  checkout?: { url?: string | null } | null;
};

/** This account's transactions for Pro, newest first. */
async function proTransactions(env: Env, customerId: string, userId: string) {
  const query = new URLSearchParams({
    customer_id: customerId,
    status: "draft,ready,paid,completed",
    order_by: "created_at[DESC]",
    per_page: "30",
  });
  const all = await call<Transaction[]>(env, `/transactions?${query}`);
  return all.filter(
    (transaction) =>
      transaction.custom_data?.user_id === userId &&
      isForProduct(transaction, env.PADDLE_PRODUCT_ID ?? ""),
  );
}

/** Still exactly what a new checkout would sell: one Pro licence at today's price. */
function isCurrentOffer(env: Env, { items }: Transaction): boolean {
  return (
    items?.length === 1 && items[0].price?.id === env.PADDLE_PRICE_ID && items[0].quantity === 1
  );
}

/**
 * Starts a checkout for the signed-in user. The user id rides along in custom data and comes
 * back in the signed webhook, which is what activates the licence. `from` (what led to
 * Pro) comes back the same way. Returns the checkout URL
 * (animata.design/pro with the transaction id, which opens the checkout there).
 *
 * Nobody pays twice: an account's unpaid checkout is opened again instead of a second one, and
 * the provider takes one payment per transaction. Returns null when the account has paid already
 * and only the payment event is still missing. `settled` holds the transactions whose event has
 * arrived; after a refund they don't stand in the way of buying again.
 */
export async function createCheckout(
  env: Env,
  user: { id: string; email: string },
  knownCustomerId: string | null,
  from: ProFrom,
  settled: ReadonlySet<string> = new Set(),
): Promise<string | null> {
  const customerId = knownCustomerId ?? (await customerFor(env, user.email));
  const earlier = await proTransactions(env, customerId, user.id);
  const isPaid = ({ status }: Transaction) => status === "paid" || status === "completed";
  if (earlier.some((transaction) => isPaid(transaction) && !settled.has(transaction.id)))
    return null;
  const transaction =
    earlier.find((unpaid) => !isPaid(unpaid) && isCurrentOffer(env, unpaid)) ??
    (await call<Transaction>(env, "/transactions", {
      method: "POST",
      body: JSON.stringify({
        items: [{ price_id: env.PADDLE_PRICE_ID, quantity: 1 }],
        custom_data: { user_id: user.id, from },
        customer_id: customerId,
        checkout: { url: `${env.SITE_ORIGIN}/pro` },
      }),
    }));
  const url = transaction.checkout?.url;
  if (!url) throw new Error("payment API returned no checkout URL");
  const target = new URL(url);
  // Never send the browser anywhere but our own checkout page.
  if (target.origin !== env.SITE_ORIGIN || target.pathname !== "/pro")
    throw new Error("checkout URL is not the checkout page");
  return target.toString();
}

/** Whether refunds have returned the whole payment, in one part or several. */
export async function isRefundedInFull(env: Env, transactionId: string): Promise<boolean> {
  const { details } = await call<{
    details?: { adjusted_totals?: { grand_total?: string | null } | null } | null;
  }>(env, `/transactions/${encodeURIComponent(transactionId)}`);
  const left = details?.adjusted_totals?.grand_total;
  if (!left) throw new Error(`payment API gave no adjusted total for ${transactionId}`);
  return Number(left) <= 0;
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
