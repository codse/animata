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
  /** Client-side token for the checkout page; public by design. */
  PADDLE_CLIENT_TOKEN?: string;
};

export const intVar = (value: string | undefined, fallback: number): number => {
  const n = Number.parseInt(value ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
