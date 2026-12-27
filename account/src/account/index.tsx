/**
 * The account app on account.animata.design: sign in, Pro checkout, tokens. The session cookie never
 * leaves this host, and the payment provider's script never loads on it: a checkout opens on
 * animata.design/pro. The old checkout host, pay.animata.design, only redirects there.
 */

import URBANIST_500 from "@fontsource/urbanist/files/urbanist-latin-500-normal.woff2";
import URBANIST_600 from "@fontsource/urbanist/files/urbanist-latin-600-normal.woff2";
import type { ReactElement } from "react";
import { legalConfig } from "@/config/legal";
import { isSiteMedia, siteMedia } from "@/lib/site-media";
import { type Env, intVar, mayStartCheckout } from "../shared/env.ts";
import { hasAccess, type LicenceRow } from "../shared/licence.ts";
import { type Track, tracker } from "../shared/metrics.ts";
import { readProFrom } from "../shared/pro-from.ts";
import { withinHourlyLimit } from "../shared/rate.ts";
import { isItemName, readItem } from "../shared/registry.ts";
import { sha256Hex } from "../shared/token.ts";
import { recordUse, VIA_SITE } from "../shared/use.ts";
import { APP_JS, THEME_JS } from "./assets.ts";
import { type Auth, createAuth, emailSignIn, githubSignIn } from "./auth.ts";
import { buyingCookie, isBuying } from "./buying.ts";
import { sendPaidTwiceEmail } from "./email/send.ts";
import { billingPortalUrl, createCheckout, paymentsConfigured } from "./paddle-api.ts";
import { reportPaidTwice } from "./paid-twice.ts";
import {
  isEmail,
  LINKS_PER_HOUR,
  linkTimeLeft,
  readSentLink,
  sentLinkCookie,
} from "./sent-link.ts";
import { cleanTokenName, createToken, EXPIRY_DAYS, listTokens, revokeToken } from "./tokens.ts";
import APP_CSS from "./ui/app.generated.css";
import {
  AccountPage,
  type AccountView,
  LinkSentPage,
  MessagePage,
  RevokePage,
  type Shell,
  SignInPage,
  type SignInProblem,
  TokenCreatedPage,
  TooManyLinksPage,
} from "./ui/pages.tsx";
import { renderPage } from "./ui/render.ts";
import { handlePaymentWebhook } from "./webhook.ts";

const HINT_COOKIE = "animata_signed_in";

/** Every Set-Cookie header, kept apart (a plain get() would join them with commas). */
function setCookies(headers: Headers): string[] {
  const all = headers as Headers & {
    getSetCookie?: () => string[];
    getAll?: (name: string) => string[];
  };
  return all.getSetCookie?.() ?? all.getAll?.("set-cookie") ?? [];
}

function securityHeaders(env: Env): Record<string, string> {
  const csp = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' https://assets.animata.design",
    "connect-src 'self'",
    "base-uri 'none'",
    // Forms redirect to GitHub sign-in, the checkout on /pro and the billing portal.
    `form-action 'self' https://github.com ${env.SITE_ORIGIN} https://*.paddle.com`,
    "frame-ancestors 'none'",
  ];
  return {
    "content-security-policy": csp.join("; "),
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin",
    "cross-origin-opener-policy": "same-origin",
    "permissions-policy": "camera=(), microphone=(), geolocation=()",
    ...(env.ACCOUNT_ORIGIN.startsWith("https://")
      ? { "strict-transport-security": "max-age=63072000" }
      : {}),
  };
}

function withHeaders(response: Response, headers: Record<string, string>): Response {
  const out = new Response(response.body, response);
  for (const [key, value] of Object.entries(headers))
    if (!out.headers.has(key)) out.headers.set(key, value);
  return out;
}

function html(page: ReactElement, status = 200, cookies: string[] = []) {
  const headers = new Headers({
    "content-type": "text/html; charset=utf-8",
    "cache-control": "no-store",
  });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(renderPage(page), { status, headers });
}

const SCRIPTS: Record<string, string> = { "/theme.js": THEME_JS, "/app.js": APP_JS };

const FONTS: Record<string, ArrayBuffer> = {
  "/urbanist-500.woff2": URBANIST_500,
  "/urbanist-600.woff2": URBANIST_600,
};

/** The stylesheet, fonts, pictures and scripts of the account pages. */
function staticFile(pathname: string): Response | null {
  const cache = "public, max-age=300";
  if (pathname === "/app.css")
    return new Response(APP_CSS, {
      headers: { "content-type": "text/css; charset=utf-8", "cache-control": cache },
    });
  const font = FONTS[pathname];
  if (font)
    return new Response(font, {
      headers: {
        "content-type": "font/woff2",
        "cache-control": "public, max-age=31536000",
        // The sign-in email uses the font too, and mail apps ask for it from their own origin.
        "access-control-allow-origin": "*",
      },
    });
  // Where the pictures were before they moved to storage. Inboxes load them long after an email is
  // sent, so these addresses have to keep working.
  const picture = `account${pathname}`;
  if (/^\/(email|slats)\//.test(pathname) && isSiteMedia(picture))
    return Response.redirect(siteMedia(picture), 301);
  const script = SCRIPTS[pathname];
  if (script)
    return new Response(script, {
      headers: { "content-type": "text/javascript; charset=utf-8", "cache-control": cache },
    });
  return null;
}

const redirect = (location: string, cookies: string[] = []) => {
  const headers = new Headers({ location, "cache-control": "no-store" });
  for (const cookie of cookies) headers.append("set-cookie", cookie);
  return new Response(null, { status: 303, headers });
};

/** The signed-in hint for animata.design: no secret in it, just enough to show an account link. */
function hintCookie(env: Env, on: boolean): string {
  const parts = [
    `${HINT_COOKIE}=${on ? "1" : ""}`,
    "Path=/",
    "SameSite=Lax",
    on ? "Max-Age=2592000" : "Max-Age=0",
  ];
  if (env.HINT_COOKIE_DOMAIN) parts.push(`Domain=${env.HINT_COOKIE_DOMAIN}`);
  if (env.ACCOUNT_ORIGIN.startsWith("https://")) parts.push("Secure");
  return parts.join("; ");
}

async function currentUser(auth: Auth, request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  return session?.user ?? null;
}

/** The account's licence row that matters most: one with access, else the newest. */
const licenceOf = (env: Env, userId: string) =>
  env.DB.prepare(
    `select * from licence where user_id = ?1
      order by status in ('active', 'trialing', 'past_due') desc, event_at desc limit 1`,
  )
    .bind(userId)
    .first<LicenceRow>();

/** Runs a Better Auth endpoint and turns its JSON `{ url }` answer into a redirect, keeping its cookies. */
async function redirectFromAuth(response: Response, fallback: string): Promise<Response> {
  const body = (await response
    .clone()
    .json()
    .catch(() => null)) as { url?: string } | null;
  const cookies = setCookies(response.headers);
  return redirect(response.ok && body?.url ? body.url : fallback, cookies);
}

async function formOf(request: Request): Promise<FormData> {
  return request.formData().catch(() => new FormData());
}

const secure = (env: Env) => env.ACCOUNT_ORIGIN.startsWith("https://");

/** What went wrong with a sign-in, from the address the library or GitHub sent the visitor back to. */
function signInProblem(params: URLSearchParams): SignInProblem | undefined {
  const error = params.get("error");
  if (!error) return undefined;
  if (error === "github") return { kind: "github" };
  const sent = Number(params.get("sent"));
  if (error !== "INVALID_TOKEN" || !sent) return { kind: "other" };
  return { kind: linkTimeLeft(sent) > 0 ? "used" : "expired" };
}

const emailPaidTwice = (env: Env) =>
  reportPaidTwice(env, (transaction) => sendPaidTwiceEmail(env, legalConfig.email, transaction));

async function routeAccount(
  request: Request,
  env: Env,
  track: Track,
  ctx: ExecutionContext,
): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method;
  const from = readProFrom(request.headers.get("cookie"));
  const auth = createAuth(env, () => track("account_created", from));

  const file = staticFile(pathname);
  if (file) return file;

  if (pathname === "/api/paddle" && method === "POST") {
    const response = await handlePaymentWebhook(request, env, new Date(), track);
    if (response.ok) ctx.waitUntil(emailPaidTwice(env));
    return response;
  }
  // Only the sign-in return trips reach the auth library directly. Starting a sign-in goes through
  // the routes below, which check the origin and limit how many emails can be asked for.
  if (pathname.startsWith("/api/auth/")) {
    const returnTrip =
      pathname.startsWith("/api/auth/callback/") ||
      pathname === "/api/auth/magic-link/verify" ||
      pathname === "/api/auth/error";
    if (method !== "GET" || !returnTrip) return new Response("Not found", { status: 404 });
    return auth.handler(request);
  }
  if (pathname.startsWith("/api/source/"))
    return sourceForSite(request, env, auth, pathname.slice("/api/source/".length));

  if (pathname === "/api/checkout" && method === "GET") return checkoutSettings(env);

  // Every other write must come from an account page: no cross-site form posts. The one exception is
  // the Get Pro button on animata.design/pro, which can only open a checkout.
  const origin = request.headers.get("origin");
  const allowed =
    origin === env.ACCOUNT_ORIGIN || (pathname === "/checkout" && origin === env.SITE_ORIGIN);
  if (method === "POST" && !allowed) {
    return html(
      <MessagePage
        shell={{ site: env.SITE_ORIGIN }}
        title="Request refused"
        message="This request did not come from the account page."
      />,
      403,
    );
  }

  if (pathname === "/sign-in/github" && method === "POST") {
    if (!githubSignIn(env)) return redirect("/");
    const response = await auth.api.signInSocial({
      body: {
        provider: "github",
        callbackURL: `${env.ACCOUNT_ORIGIN}/`,
        errorCallbackURL: `${env.ACCOUNT_ORIGIN}/?error=github`,
      },
      headers: request.headers,
      asResponse: true,
    });
    return redirectFromAuth(response, "/?error=github");
  }

  if (pathname === "/sign-in/email" && method === "POST") {
    if (!emailSignIn(env)) return redirect("/");
    const email = String((await formOf(request)).get("email") ?? "")
      .trim()
      .toLowerCase();
    const shell = { site: env.SITE_ORIGIN };
    const github = githubSignIn(env);
    const wrong = (message: string, status: number) =>
      html(
        <SignInPage
          shell={shell}
          github={github}
          email
          problem={{ kind: "email", message, value: email.slice(0, 254) }}
          buying={isBuying(request.headers.get("cookie"))}
        />,
        status,
      );
    if (!isEmail(email)) {
      return wrong(
        /^[^\s@]+@[^\s@]+$/.test(email)
          ? "That address looks unfinished. Check the part after the @."
          : "Enter an email address, like you@example.com.",
        400,
      );
    }
    // At most 5 links an hour to one address, and 20 from one network, so the form can't be used to flood inboxes.
    const ip = request.headers.get("cf-connecting-ip") ?? "local";
    if (!(await withinHourlyLimit(env.DB, `email:${await sha256Hex(email)}`, LINKS_PER_HOUR)))
      return html(<TooManyLinksPage shell={shell} github={github} scope="email" />, 429);
    if (!(await withinHourlyLimit(env.DB, `ip:${await sha256Hex(ip)}`, 20)))
      return html(<TooManyLinksPage shell={shell} github={github} scope="network" />, 429);
    const at = Date.now();
    const response = await auth.api.signInMagicLink({
      // The library reports a used link and an old one alike, so the way back says when it was sent.
      body: {
        email,
        callbackURL: `${env.ACCOUNT_ORIGIN}/`,
        errorCallbackURL: `${env.ACCOUNT_ORIGIN}/?sent=${at}`,
      },
      headers: request.headers,
      asResponse: true,
    });
    if (!response.ok) return wrong("We couldn’t send the email. Try again in a minute.", 502);
    const last = readSentLink(request.headers.get("cookie"));
    const sends = last?.email === email ? last.sends + 1 : 1;
    // A redirect, so reloading the next page doesn't send another email.
    return redirect("/sign-in/sent", [
      sentLinkCookie({ email, at, sends: Math.min(sends, 99) }, secure(env)),
    ]);
  }

  if (pathname === "/sign-in/sent" && method === "GET") {
    const link = readSentLink(request.headers.get("cookie"));
    if (!link || !emailSignIn(env)) return redirect("/");
    return html(<LinkSentPage shell={{ site: env.SITE_ORIGIN }} link={link} />);
  }

  if (pathname === "/sign-out" && method === "POST") {
    const response = await auth.api.signOut({ headers: request.headers, asResponse: true });
    return redirect("/", [
      ...setCookies(response.headers),
      hintCookie(env, false),
      sentLinkCookie(null, secure(env)),
      buyingCookie(false, secure(env)),
    ]);
  }

  // Never for someone who just paid: the payment may still be on its way here.
  const paid = url.searchParams.get("checkout") === "done";
  const pressed = isBuying(request.headers.get("cookie"));
  const buying = pressed && !paid;
  const user = await currentUser(auth, request);
  if (!user) {
    // Get Pro, signed out: sign in first, then the checkout opens by itself.
    if (method === "POST" && pathname === "/checkout" && paymentsConfigured(env))
      return redirect("/", [buyingCookie(true, secure(env))]);
    if (method !== "GET" || pathname !== "/") return redirect("/");
    return html(
      <SignInPage
        shell={{ site: env.SITE_ORIGIN }}
        github={githubSignIn(env)}
        email={emailSignIn(env)}
        problem={signInProblem(url.searchParams)}
        buying={buying}
      />,
      200,
      [hintCookie(env, false), ...(pressed && paid ? [buyingCookie(false, secure(env))] : [])],
    );
  }

  const licence = await licenceOf(env, user.id);
  const canBuy = paymentsConfigured(env) && mayStartCheckout(env, user) && !hasAccess(licence);
  const maxTokens = intVar(env.MAX_TOKENS, 10);
  const shell: Shell = { site: env.SITE_ORIGIN, email: user.email };
  const view = async (extra: Pick<AccountView, "error" | "checkoutFailed" | "paying"> = {}) => (
    <AccountPage
      shell={shell}
      view={{
        email: user.email,
        pro: hasAccess(licence),
        status: licence?.status ?? null,
        periodEndsAt: licence?.period_ends_at ?? null,
        canBuy,
        needsVerifiedEmail: !user.emailVerified,
        canEmail: emailSignIn(env),
        canManageBilling: paymentsConfigured(env) && !!licence?.customer_id,
        tokens: hasAccess(licence) ? await listTokens(env.DB, user.id) : [],
        maxTokens,
        userId: user.id,
        ...extra,
      }}
    />
  );

  const startCheckout = async (cookies: string[] = []) => {
    try {
      const { results } = await env.DB.prepare(
        "select source, transaction_id from licence where user_id = ?1",
      )
        .bind(user.id)
        .all<{ source: string; transaction_id: string | null }>();
      const settled = new Set(results.flatMap((row) => [row.source, row.transaction_id ?? ""]));
      const checkout = await createCheckout(env, user, licence?.customer_id ?? null, from, settled);
      // Paid already: the page that waits for the payment event, never a second checkout.
      if (!checkout) return redirect("/?checkout=done", cookies);
      track("checkout_started", from);
      return redirect(checkout, cookies);
    } catch (error) {
      console.error("checkout", error);
      return html(await view({ checkoutFailed: true }), 502, cookies);
    }
  };

  if (pathname === "/" && method === "GET") {
    if (buying && canBuy)
      return startCheckout([
        buyingCookie(false, secure(env)),
        hintCookie(env, true),
        sentLinkCookie(null, secure(env)),
      ]);
    const paying = paid && !hasAccess(licence);
    return html(await view({ paying }), 200, [
      hintCookie(env, true),
      sentLinkCookie(null, secure(env)),
      // Only an email still to be confirmed keeps the checkout waiting.
      ...(pressed && (paid || user.emailVerified) ? [buyingCookie(false, secure(env))] : []),
    ]);
  }

  // What the page after a payment asks. Only the buyer's own account counts as an answer.
  if (pathname === "/checkout/status" && method === "GET") {
    const pro = url.searchParams.get("for") === user.id && hasAccess(licence);
    return Response.json({ pro }, { headers: { "cache-control": "private, no-store" } });
  }

  if (pathname === "/checkout" && method === "POST") {
    if (canBuy) return startCheckout([buyingCookie(false, secure(env))]);
    // Someone who still has to confirm their email gets the checkout right after.
    const later = paymentsConfigured(env) && !user.emailVerified && !hasAccess(licence);
    return redirect("/", later ? [buyingCookie(true, secure(env))] : []);
  }

  if (pathname === "/billing" && method === "POST") {
    if (!paymentsConfigured(env) || !licence?.customer_id) return redirect("/");
    try {
      return redirect(await billingPortalUrl(env, licence.customer_id, licence.subscription_id));
    } catch (error) {
      console.error("billing", error);
      return html(
        await view({ error: "The billing page couldn’t open. Try again in a minute." }),
        502,
      );
    }
  }

  if (pathname === "/tokens" && method === "POST") {
    if (!hasAccess(licence)) return redirect("/");
    const form = await formOf(request);
    const name = cleanTokenName(form.get("name"));
    const expires = String(form.get("expires") ?? "never");
    if (!name || !Object.hasOwn(EXPIRY_DAYS, expires))
      return html(await view({ error: "Give the token a name." }), 400);
    const created = await createToken(env.DB, user.id, name, EXPIRY_DAYS[expires], maxTokens);
    if ("error" in created) return html(await view({ error: created.error }), 400);
    // The token can't be shown again, so a failed count must not lose it.
    const tokens = await listTokens(env.DB, user.id).catch((error) => {
      console.error("tokens", error);
      return null;
    });
    return html(
      <TokenCreatedPage
        shell={shell}
        name={name}
        token={created.token}
        tokens={tokens}
        maxTokens={maxTokens}
      />,
    );
  }

  const revoke = /^\/tokens\/([0-9a-f-]{36})\/revoke$/.exec(pathname);
  if (revoke) {
    const id = revoke[1];
    if (method === "POST") {
      await revokeToken(env.DB, user.id, id);
      return redirect("/");
    }
    const tokens = await listTokens(env.DB, user.id);
    const token = tokens.find((t) => t.id === id);
    if (!token) return redirect("/");
    return html(<RevokePage shell={shell} token={token} tokens={tokens} maxTokens={maxTokens} />);
  }

  return html(
    <MessagePage shell={shell} title="Not found" message="There is no page here." />,
    404,
  );
}

/**
 * One Pro component's files for the Source tab on animata.design. The site calls it with the
 * account cookie (same site, so the Lax cookie is sent); it answers only with source, and only
 * to a signed-in Pro account.
 */
async function sourceForSite(
  request: Request,
  env: Env,
  auth: Auth,
  name: string,
): Promise<Response> {
  const origin = request.headers.get("origin");
  const allowed = origin === env.SITE_ORIGIN || origin === env.ACCOUNT_ORIGIN;
  const cors: Record<string, string> = allowed
    ? {
        "access-control-allow-origin": origin!,
        "access-control-allow-credentials": "true",
        vary: "Origin",
      }
    : { vary: "Origin" };
  const json = (body: unknown, status = 200) =>
    Response.json(body, { status, headers: { ...cors, "cache-control": "private, no-store" } });
  if (request.method !== "GET") return json({ error: "Method not allowed." }, 405);
  if (!allowed) return json({ error: "Not allowed from this origin." }, 403);
  if (!isItemName(name)) return json({ error: "Not found." }, 404);
  const user = await currentUser(auth, request);
  if (!user) return json({ error: "Sign in to see the source." }, 401);
  if (!hasAccess(await licenceOf(env, user.id)))
    return json({ error: "Animata Pro is needed to see the source." }, 403);
  if (!(await withinHourlyLimit(env.DB, `source:${user.id}`, 300)))
    return json({ error: "Too many requests." }, 429);
  const item = await readItem(env.PRO, name);
  if (!item) return json({ error: "Not found." }, 404);
  await recordUse(env.DB, { userId: user.id, item: name, via: VIA_SITE });
  const parsed = JSON.parse(item) as {
    files?: { path?: string; target?: string; content?: string }[];
    dependencies?: unknown;
    registryDependencies?: unknown;
  };
  const names = (list: unknown) =>
    Array.isArray(list) ? list.filter((d): d is string => typeof d === "string") : [];
  const files = (parsed.files ?? []).map((f) => ({
    path: f.target ?? f.path ?? "",
    content: f.content ?? "",
  }));
  return json({
    files,
    dependencies: names(parsed.dependencies),
    registryDependencies: names(parsed.registryDependencies),
  });
}

/**
 * What animata.design/pro needs to open a checkout: the payment provider's client token, which is
 * public by design, and whether it is a test one. Asked for only when there is a checkout to open.
 */
function checkoutSettings(env: Env): Response {
  return Response.json(
    {
      token: env.PADDLE_CLIENT_TOKEN ?? "",
      environment: env.PADDLE_ENV === "production" ? "production" : "sandbox",
    },
    {
      headers: {
        "access-control-allow-origin": env.SITE_ORIGIN,
        "cache-control": "no-store",
        vary: "Origin",
      },
    },
  );
}

/** The old checkout host. A link to a checkout that was already started still opens it. */
function checkoutMoved(request: Request, env: Env): Response {
  const target = new URL("/pro", env.SITE_ORIGIN);
  const transaction = new URL(request.url).searchParams.get("_ptxn");
  if (transaction) target.searchParams.set("_ptxn", transaction);
  return Response.redirect(target.toString(), 302);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const moved = new URL(request.url).host === new URL(env.PAY_ORIGIN).host;
    try {
      const response = moved
        ? checkoutMoved(request, env)
        : await routeAccount(request, env, tracker(env, ctx), ctx);
      return withHeaders(response, securityHeaders(env));
    } catch (error) {
      console.error("account", error);
      return withHeaders(
        html(
          <MessagePage
            shell={{ site: env.SITE_ORIGIN, account: env.ACCOUNT_ORIGIN }}
            title="Something went wrong"
            message="Try again in a minute."
          />,
          500,
        ),
        securityHeaders(env),
      );
    }
  },
  scheduled: (_event: ScheduledController, env: Env) => emailPaidTwice(env),
} satisfies ExportedHandler<Env>;
