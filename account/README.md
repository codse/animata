# Account and Pro registry gate

Two Cloudflare Workers built from this folder, sharing one D1 database and one private R2 bucket.

| Worker | Config | Serves |
| --- | --- | --- |
| `animata-account` | `wrangler.jsonc` | account.animata.design: sign in, Pro checkout, tokens, the Source tab API. pay.animata.design, the old checkout page, redirects to animata.design/pro. |
| `animata-pro-gate` | `wrangler.gate.jsonc` | animata.design/pro/r/*: Pro registry items for a valid token. |

## Pages

The pages are React components, rendered to HTML on the server. They ship no React to the browser.
The stylesheet is built from the site's theme (`styles/theme.css`) by `pnpm build:css`, which
Wrangler runs before every dev run and deploy.

- `src/account/ui/pages.tsx`: the account host. One column, one typeface, and a row of ten slats
  (`ten-slats.tsx`) that counts something real: minutes left on a sign-in link, then tokens left to
  make.
- `src/account/ui/controls.tsx`: the buttons, links and fields. They are plain controls,
  because the site's `Button` needs inline styles, which the account host's policy blocks. Use
  `Submit` for a form's button: it is disabled and shows its `busy` label while the form is sent.
- `src/account/email/`: the sign-in email. Its pictures are in storage (`pnpm media:upload` in the
  repo root); the old `/email/` addresses redirect there. Never delete one that was ever sent,
  because inboxes load them later.

After a sign-in link is sent, a short-lived `animata_link` cookie remembers the address and the
time (`sent-link.ts`), so the next page can be reloaded, count down and send the link again.

## Checkout

Get Pro on animata.design/pro posts to `/checkout` here. A signed-in buyer gets a transaction and goes
back to `/pro?_ptxn=…`, where the site opens the payment provider's checkout over the page. A buyer who
is signed out signs in first: a short-lived `animata_buying` cookie (`buying.ts`) remembers the press,
and the checkout opens right after. The site reads the public client token from `/api/checkout`.

## Security model

- The session cookie is host-only on the account host. Pages there load no third-party code
  (strict CSP, no inline script), and every form post must carry the account origin. `/checkout` also takes the site's origin,
  because it can only open a checkout.
- The payment provider's script loads on animata.design/pro, never on the account host. The site
  has no session cookie, and the script loads only when there is a checkout to open.
- Tokens are `anp_` plus 40 random characters. Only their SHA-256 hash is stored, and each token
  is shown once. Tokens can be revoked, can expire, record when they were last used, and are
  rate limited per hour.
- Business events (new account, checkout started, purchase, refund, install) are sent by the
  Workers (`src/shared/metrics.ts`), never by a script on a page. They carry no name, email, account
  id or token. Sending starts once POSTHOG_KEY, the analytics project's public key, is set as a
  plain variable on both Workers.
- Payment webhooks are checked against their HMAC signature and timestamp. Each event is applied
  once, and an older event never overrides a newer one.
- Only a payment for PADDLE_PRODUCT_ID grants Pro. The browser can open a checkout with any price and
  any account id, so neither counts as proof of what was bought.
- Nobody pays twice: an account's unpaid checkout is opened again instead of a second one, and an
  account whose payment is still being confirmed gets no checkout. If a second payment still
  arrives, it is noted in the `paid_twice` table and we get an email with the transaction to
  refund, tried again every hour until it is sent.
- A refund of the whole payment, in one part or several, or a chargeback ends Pro. After a chargeback
  is reversed, give access back by hand.
- The `pro_use` table records which account installed which item, or opened its source, how often
  and with which token. It stays in our own database. See "Who installed what" below.
- Only the Pro release step writes to the bucket. The site build holds no key to it.

## Who installed what

```bash
wrangler d1 execute animata-account --remote --command \
  'select u.email, p.item, coalesce(t.name, p.via) as via, p.count, p.first_at, p.last_at
     from pro_use p join "user" u on u.id = p.user_id left join pro_token t on t.id = p.via
    order by p.last_at desc limit 100'
```

`count` is how often the item was installed or opened. The shadcn CLI asks for an item more than once
per install, so asking again within a minute counts as the same use. A token with far more items or
uses than the others may be shared: the account's owner can revoke it.

## Local development

```bash
cp .dev.vars.example .dev.vars          # local values; email sign-in links print to the log
pnpm db:migrate:local
pnpm dev > /tmp/acct.log                # http://localhost:8787 (the old checkout host is 127.0.0.1:8787)
pnpm dev:gate                           # http://localhost:8788/pro/r/<category>-<name>.json
```

The end-to-end check installs `background-aurora` through the gate, so local storage needs
the `latest` pointer and `releases/<release>/r/background-aurora.json`. The Pro components'
private repository has the release script that writes both; from a checkout of it, next to this
one, run `node scripts/release.mjs --site ../animata --local --promote`. Then run the check, which
deletes local account data first:

```bash
node --experimental-strip-types scripts/e2e-local.mjs
pnpm test                               # unit tests
```

## First deploy

1. `wrangler d1 create animata-account`, put its id in both configs, then run `pnpm db:migrate`.
2. `wrangler r2 bucket create animata-pro-registry`.
3. Secrets: `wrangler secret put` BETTER_AUTH_SECRET, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET,
   PLUNK_SECRET_KEY, PADDLE_API_KEY and PADDLE_WEBHOOK_SECRET. Then set the plain variables
   PADDLE_PRICE_ID and PADDLE_CLIENT_TOKEN in the dashboard. PADDLE_PRODUCT_ID, the product that
   price belongs to, is in `wrangler.jsonc`. While PADDLE_ENV is sandbox, only
   the emails in SANDBOX_BUYERS can buy or be granted Pro; set it to the testers' emails. The
   account must have verified that email, by email link or on GitHub.
4. In the payment dashboard, get `animata.design` approved as a checkout domain and set the
   notification URL to `https://account.animata.design/api/paddle`. Every checkout names its own
   page, so the account's default payment link can stay on another site.
5. In the GitHub OAuth app, set the callback URL to
   `https://account.animata.design/api/auth/callback/github`.
6. Release the site first (`docs/RELEASING.md`) and wait until it is live, because `/pro` opens the
   checkouts. Then run `pnpm deploy`.

## Switching to live payments

1. Set PADDLE_ENV to `production` in `wrangler.jsonc`. A value set only in the dashboard is
   replaced by the one in the file on the next deploy.
2. Replace PADDLE_API_KEY, PADDLE_WEBHOOK_SECRET, PADDLE_PRICE_ID and PADDLE_CLIENT_TOKEN with
   the live ones, and PADDLE_PRODUCT_ID in `wrangler.jsonc`. The API key and the webhook secret must
   be secrets, never plain variables, which anyone with dashboard access can read.
3. Upload the Pro items first, so a buyer has something to install. While PADDLE_PRICE_ID is
   empty, the account page says checkout is not open yet.
4. Run `pnpm db:migrate`, then `pnpm deploy`, and check that checkout works, with an account that has no test licence.
5. Remove the licences that test payments created. They keep granting Pro otherwise, and their
   customer ids don't exist in the live payment account.
6. In the payment dashboard, archive every other price of the Pro product, now and whenever the price
   changes: any active price of it grants Pro. Limit every discount to the product it is for.
7. Once checkout is open, fix problems with a new deploy instead of going back to a version from
   before the product check and the `paid_twice` table. An older version accepts payments for any
   product, and marks chargebacks and second payments as handled without acting on them.
