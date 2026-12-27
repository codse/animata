export type Env = {
  DB: D1Database;
  PRO: R2Bucket;
  /** https://account.animata.design */
  ACCOUNT_ORIGIN: string;
  /** https://pay.animata.design, the old checkout page. It redirects to /pro on SITE_ORIGIN. */
  PAY_ORIGIN: string;
  /** https://animata.design */
  SITE_ORIGIN: string;
  /** .animata.design for the signed-in hint cookie; empty in local dev. */
  HINT_COOKIE_DOMAIN: string;
  MAX_TOKENS: string;
  TOKEN_HOURLY_LIMIT: string;
  BETTER_AUTH_SECRET: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  /** Transactional email for sign-in links. Without it, email sign-in is hidden. */
  PLUNK_SECRET_KEY?: string;
  PADDLE_ENV: "sandbox" | "production";
  PADDLE_API_KEY?: string;
  PADDLE_WEBHOOK_SECRET?: string;
  PADDLE_PRICE_ID?: string;
  /** The Animata Pro product. Only a payment for one of its prices grants Pro. */
  PADDLE_PRODUCT_ID?: string;
  /** Client-side token that /pro opens the checkout with; public by design. */
  PADDLE_CLIENT_TOKEN?: string;
  /**
   * Emails, comma-separated, that may buy while PADDLE_ENV is sandbox. Sandbox payments use test
   * cards, so without this list anyone could unlock Pro on a live site that is still testing.
   */
  SANDBOX_BUYERS?: string;
  /** The analytics project's public key. Without it no business event is sent. */
  POSTHOG_KEY?: string;
  /** Defaults to https://us.i.posthog.com. */
  POSTHOG_HOST?: string;
};

/**
 * Whether this account may buy and be granted Pro. Always true with live payments; in sandbox,
 * only for the emails in SANDBOX_BUYERS (none when it is empty), and only once the account has
 * proved it owns the address: GitHub sign-in also accepts addresses GitHub hasn't verified.
 * `emailVerified` is a boolean from the session and 0 or 1 from the database.
 */
export function mayBuy(
  env: Pick<Env, "PADDLE_ENV" | "SANDBOX_BUYERS">,
  user: { email: string; emailVerified: boolean | number },
): boolean {
  if (env.PADDLE_ENV === "production") return true;
  if (!user.emailVerified) return false;
  const wanted = user.email.trim().toLowerCase();
  return (env.SANDBOX_BUYERS ?? "")
    .split(",")
    .some((entry) => entry.trim().toLowerCase() === wanted && wanted !== "");
}

/**
 * Whether this account may start a checkout. It must have proved it owns its address, because the
 * checkout reuses the payment customer with that email, and the billing page then shows that
 * customer's invoices. A payment that was already made is granted by `mayBuy` alone.
 */
export const mayStartCheckout = (
  env: Pick<Env, "PADDLE_ENV" | "SANDBOX_BUYERS">,
  user: { email: string; emailVerified: boolean | number },
): boolean => !!user.emailVerified && mayBuy(env, user);

export const intVar = (value: string | undefined, fallback: number): number => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
