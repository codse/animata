/** Server-rendered pages. Plain on purpose: the account look is still being designed. */

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export const h = escapeHtml;

export function page(title: string, body: string, opts: { email?: string } = {}): string {
  const bar = opts.email
    ? `<form method="post" action="/sign-out" class="bar-end"><span class="mute">${h(opts.email)}</span><button class="ghost">Sign out</button></form>`
    : "";
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${h(title)} · Animata</title>
<link rel="stylesheet" href="/app.css">
<script src="/app.js" defer></script>
</head>
<body>
<header class="bar"><a href="/" class="brand">animata</a><span class="mute">Account</span>${bar}</header>
<main>${body}</main>
</body>
</html>`;
}

const fmtDate = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" })
    : "";

export function relative(iso: string | null, now = new Date()): string {
  if (!iso) return "Never";
  const minutes = Math.round((now.getTime() - Date.parse(iso)) / 60_000);
  if (minutes < 2) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return fmtDate(iso);
}

export function signInPage(opts: {
  github: boolean;
  email: boolean;
  error?: string;
  sent?: string;
}): string {
  if (opts.sent) {
    return page(
      "Check your email",
      `<section class="narrow"><h1>Check your email</h1>
<p>We sent a sign-in link to <strong>${h(opts.sent)}</strong>. It works once, for the next 10 minutes.</p>
<p><a href="/">Use a different email</a></p></section>`,
    );
  }
  const github = opts.github
    ? `<form method="post" action="/sign-in/github"><button class="primary wide">Continue with GitHub</button></form>`
    : "";
  const email = opts.email
    ? `<form method="post" action="/sign-in/email" class="stack">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" required maxlength="254">
<button class="secondary wide">Email me a sign-in link</button></form>`
    : "";
  const none = !opts.github && !opts.email ? `<p class="error">Sign-in is not set up yet.</p>` : "";
  return page(
    "Sign in",
    `<section class="narrow"><h1>Sign in to Animata</h1>
<p class="mute">Sign in to get Animata Pro and create install tokens.</p>
${opts.error ? `<p class="error">${h(opts.error)}</p>` : ""}${github}${opts.github && opts.email ? `<p class="or">or</p>` : ""}${email}${none}</section>`,
  );
}

export type AccountView = {
  email: string;
  pro: boolean;
  status: string | null;
  periodEndsAt: string | null;
  canBuy: boolean;
  canManageBilling: boolean;
  tokens: {
    id: string;
    name: string;
    hint: string;
    created_at: string;
    expires_at: string | null;
    last_used_at: string | null;
  }[];
  maxTokens: number;
  error?: string;
  notice?: string;
};

const STATUS_TEXT: Record<string, string> = {
  active: "Active",
  trialing: "Trial",
  past_due: "Payment due: your card will be tried again",
  paused: "Paused",
  canceled: "Ended",
  refunded: "Refunded",
};

export function accountPage(view: AccountView, now = new Date()): string {
  const licence = view.pro
    ? `<p><strong>Animata Pro</strong> · ${h(STATUS_TEXT[view.status ?? ""] ?? "Active")}${
        view.periodEndsAt ? ` · renews or ends ${h(fmtDate(view.periodEndsAt))}` : ""
      }</p>`
    : `<p>${view.status ? `Your Pro licence: ${h(STATUS_TEXT[view.status] ?? view.status)}.` : "You don't have Animata Pro yet."}</p>
${view.canBuy ? `<form method="post" action="/checkout"><button class="primary">Get Animata Pro</button></form>` : `<p class="mute">Checkout is not open yet.</p>`}`;
  const billing = view.canManageBilling
    ? `<form method="post" action="/billing"><button class="secondary">Invoices and billing</button></form>`
    : "";

  const rows = view.tokens
    .map(
      (t) => `<tr><td>${h(t.name)} <span class="mono mute">…${h(t.hint)}</span></td>
<td>${h(fmtDate(t.created_at))}</td><td>${h(t.expires_at ? fmtDate(t.expires_at) : "Never")}</td>
<td>${h(relative(t.last_used_at, now))}</td>
<td class="end"><a href="/tokens/${h(t.id)}/revoke">Revoke</a></td></tr>`,
    )
    .join("");
  const tokens = view.pro
    ? `<section><h2>Tokens</h2>
<p class="mute">A token lets the shadcn CLI and coding agents install Pro components. Make one per device or tool, so you can revoke one without touching the rest.</p>
<form method="post" action="/tokens" class="row">
<input name="name" placeholder="Name, like MacBook or Claude Code" required maxlength="60" aria-label="Token name">
<select name="expires" aria-label="Expires"><option value="never">Never expires</option><option value="90">90 days</option><option value="30">30 days</option></select>
<button class="primary">Create token</button></form>
${
  view.tokens.length
    ? `<table><thead><tr><th>Name</th><th>Created</th><th>Expires</th><th>Last used</th><th></th></tr></thead><tbody>${rows}</tbody></table>
<p class="mute small">${view.tokens.length} of ${view.maxTokens} tokens.</p>`
    : `<p class="empty">No tokens yet. Create one for each computer or agent that installs Pro components.</p>`
}</section>`
    : "";

  return page(
    "Account",
    `<section><h1>Account</h1>${view.error ? `<p class="error" role="alert">${h(view.error)}</p>` : ""}${view.notice ? `<p class="notice">${h(view.notice)}</p>` : ""}${licence}${billing}</section>${tokens}`,
    { email: view.email },
  );
}

export function tokenCreatedPage(
  email: string,
  name: string,
  token: string,
  siteOrigin: string,
): string {
  const env = `ANIMATA_PRO_TOKEN=${token}`;
  const json = `"registries": {
  "@animata-pro": {
    "url": "${siteOrigin}/pro/r/{name}.json",
    "headers": { "Authorization": "Bearer \${ANIMATA_PRO_TOKEN}" }
  }
}`;
  return page(
    "Token created",
    `<section><h1>Token created: ${h(name)}</h1>
<p>Copy it now. For your safety it is shown only once; if you lose it, revoke it and make a new one.</p>
<div class="code"><pre id="token" class="mono">${h(token)}</pre><button class="secondary" data-copy="token">Copy</button></div>
<h2>Set it up</h2>
<p>1. Add it to <code>.env.local</code> in your project (keep that file out of git):</p>
<div class="code"><pre id="envline" class="mono">${h(env)}</pre><button class="secondary" data-copy="envline">Copy</button></div>
<p>2. Add the Pro registry to <code>components.json</code>:</p>
<div class="code"><pre id="registry" class="mono">${h(json)}</pre><button class="secondary" data-copy="registry">Copy</button></div>
<p>3. Install a Pro component, for example:</p>
<div class="code"><pre id="install" class="mono">npx shadcn@latest add @animata-pro/background-molten-light</pre><button class="secondary" data-copy="install">Copy</button></div>
<p><a class="button primary" href="/">Done</a></p></section>`,
    { email },
  );
}

export function revokePage(
  email: string,
  token: { id: string; name: string; hint: string },
): string {
  return page(
    "Revoke token",
    `<section class="narrow"><h1>Revoke ${h(token.name)}?</h1>
<p>Anything using the token ending <span class="mono">…${h(token.hint)}</span> will stop installing Pro components right away. This can't be undone.</p>
<form method="post" action="/tokens/${h(token.id)}/revoke" class="row"><button class="danger">Revoke token</button><a class="button secondary" href="/">Cancel</a></form></section>`,
    { email },
  );
}

export function messagePage(title: string, message: string, email?: string): string {
  return page(
    title,
    `<section class="narrow"><h1>${h(title)}</h1><p>${h(message)}</p><p><a href="/">Back to your account</a></p></section>`,
    {
      email,
    },
  );
}

/** The checkout page on the pay host: the payment script opens the checkout for the transaction in the URL. */
export function payPage(opts: {
  clientToken: string;
  environment: string;
  accountOrigin: string;
}): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Checkout · Animata</title>
<link rel="stylesheet" href="/app.css">
<script src="https://cdn.paddle.com/paddle/v2/paddle.js" defer></script>
<script src="/pay.js" defer></script>
</head>
<body>
<main id="pay" data-token="${h(opts.clientToken)}" data-environment="${h(opts.environment)}" data-account="${h(opts.accountOrigin)}">
<section class="narrow"><h1>Animata Pro checkout</h1><p class="mute">Opening the secure checkout…</p>
<p><a href="${h(opts.accountOrigin)}/">Back to your account</a></p></section>
</main>
</body>
</html>`;
}
