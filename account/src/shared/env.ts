export type Env = {
  DB: D1Database;
  PRO: R2Bucket;
  /** https://account.animata.design */
  ACCOUNT_ORIGIN: string;
  /** https://pay.animata.design: the checkout page, the only page that loads the payment script. */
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
  /** Optional discount applied to every checkout, such as a launch price; remove it to end. */
  PADDLE_DISCOUNT_ID?: string;
  /** Client-side token for the checkout page; public by design. */
  PADDLE_CLIENT_TOKEN?: string;
  /**
   * Emails, comma-separated, that may buy while PADDLE_ENV is sandbox. Sandbox payments use test
   * cards, so without this list anyone could unlock Pro on a live site that is still testing.
   */
  SANDBOX_BUYERS?: string;
};

/**
 * Whether this account may buy and be granted Pro. Always true with live payments; in sandbox,
 * only for the emails in SANDBOX_BUYERS (none when it is empty).
 */
export function mayBuy(env: Pick<Env, "PADDLE_ENV" | "SANDBOX_BUYERS">, email: string): boolean {
  if (env.PADDLE_ENV === "production") return true;
  const wanted = email.trim().toLowerCase();
  return (env.SANDBOX_BUYERS ?? "")
    .split(",")
    .some((entry) => entry.trim().toLowerCase() === wanted && wanted !== "");
}

export const intVar = (value: string | undefined, fallback: number): number => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
