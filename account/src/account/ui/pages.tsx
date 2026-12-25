/** Account pages, rendered on the server with the site's own components and theme. */
import type { ReactNode } from "react";
import { BrandLockup } from "@/components/brand-lockup";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { legalConfig, proOffer } from "@/config/legal";
import { cn } from "@/lib/utils";
import { formatDate, relative } from "./format.ts";
import { Slats } from "./slats/slats.tsx";

/** Where the page sits: the docs site to link home to, the account host when the page is elsewhere,
 * and who is signed in. */
export type Shell = { site: string; email?: string; account?: string };

const fieldClass =
  "h-8 rounded-[10px] border-0 bg-[var(--app-ui-button-tone)] px-3 text-[14px] shadow-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground focus-visible:ring-0";

function Layout({
  title,
  shell,
  scripts = ["/app.js"],
  wide = false,
  children,
}: {
  title: string;
  shell: Shell;
  scripts?: string[];
  /** For a page with a full-width picture: a 1104px column in place of 760px. */
  wide?: boolean;
  children: ReactNode;
}) {
  const column = cn("mx-auto w-full px-4", wide ? "max-w-[1136px]" : "max-w-[760px]");
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{`${title} · Animata`}</title>
        <link rel="stylesheet" href="/app.css" />
        {/* Blocking on purpose: it sets the dark class before the first paint. */}
        <script src="/theme.js" />
        {scripts.map((src) => (
          <script key={src} src={src} defer />
        ))}
      </head>
      <body className="min-h-dvh bg-background text-[14px] leading-5 text-foreground antialiased [font-family:var(--font-sans)]">
        <header className="flex h-12 items-center gap-2 border-b border-border px-4">
          <a href={shell.site} className="text-[18px] text-foreground no-underline">
            <BrandLockup />
          </a>
          <span className="text-muted-foreground" aria-hidden="true">
            /
          </span>
          <a href={`${shell.account ?? ""}/`} className="text-foreground no-underline">
            Account
          </a>
          {shell.email ? (
            <form method="post" action="/sign-out" className="ml-auto flex items-center gap-3">
              <span className="hidden text-muted-foreground sm:inline">{shell.email}</span>
              <Button variant="ghost" size="sm">
                Sign out
              </Button>
            </form>
          ) : null}
        </header>
        <main className={cn(column, "pt-10 pb-16")}>{children}</main>
        <footer className={cn(column, "flex gap-4 pb-10 text-[13px]")}>
          {LEGAL.map(([label, path]) => (
            <a
              key={path}
              href={`${shell.site}${path}`}
              className="text-muted-foreground no-underline hover:text-foreground"
            >
              {label}
            </a>
          ))}
        </footer>
      </body>
    </html>
  );
}

/** The site's policies, linked from every page here, checkout included. */
const LEGAL = [
  ["Terms", "/terms"],
  ["Privacy", "/privacy"],
  ["Refunds", "/refunds"],
] as const;

function Title({ children }: { children: ReactNode }) {
  return <h1 className="mb-3 text-[24px] leading-8 font-medium tracking-[-0.01em]">{children}</h1>;
}

function Subtitle({ children }: { children: ReactNode }) {
  return <h2 className="mt-8 mb-2 text-[16px] leading-5 font-medium">{children}</h2>;
}

function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mb-3 text-muted-foreground", className)}>{children}</p>;
}

function ErrorText({ children }: { children: ReactNode }) {
  return (
    <p className="mb-3 text-destructive" role="alert">
      {children}
    </p>
  );
}

const Narrow = ({ children }: { children: ReactNode }) => (
  <section className="max-w-[400px]">{children}</section>
);

const linkClass = "text-[hsl(var(--link))] underline-offset-4 hover:underline";

export function SignInPage({
  shell,
  github,
  email,
  error,
  sent,
}: {
  shell: Shell;
  github: boolean;
  email: boolean;
  error?: string;
  sent?: string;
}) {
  if (sent) {
    return (
      <Layout title="Check your email" shell={shell}>
        <Narrow>
          <Title>Check your email</Title>
          <p className="mb-3">
            We sent a sign-in link to <strong className="font-medium">{sent}</strong>. It works
            once, for the next 10 minutes.
          </p>
          <a href="/" className={linkClass}>
            Use a different email
          </a>
        </Narrow>
      </Layout>
    );
  }
  return (
    <Layout title="Sign in" shell={shell}>
      <Narrow>
        <Title>Sign in to Animata</Title>
        <Muted>Sign in to get Animata Pro and create install tokens.</Muted>
        {error ? <ErrorText>{error}</ErrorText> : null}
        {github ? (
          <form method="post" action="/sign-in/github">
            <Button className="w-full">Continue with GitHub</Button>
          </form>
        ) : null}
        {github && email ? <p className="my-3 text-center text-muted-foreground">or</p> : null}
        {email ? (
          <form method="post" action="/sign-in/email" className="grid gap-2">
            <label htmlFor="email" className="text-[13px] leading-4 text-muted-foreground">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              className={fieldClass}
            />
            <Button variant="secondary" className="w-full">
              Email me a sign-in link
            </Button>
          </form>
        ) : null}
        {!github && !email ? <ErrorText>Sign-in is not set up yet.</ErrorText> : null}
      </Narrow>
    </Layout>
  );
}

export type AccountView = {
  email: string;
  pro: boolean;
  status: string | null;
  periodEndsAt: string | null;
  canBuy: boolean;
  /** Signed in with an address the account hasn't confirmed, which can't buy. */
  needsVerifiedEmail: boolean;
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

const cell = "h-10 border-b border-border px-2 text-left font-normal";

function LicenceSection({ view }: { view: AccountView }) {
  const status = STATUS_TEXT[view.status ?? ""] ?? view.status;
  if (view.pro) {
    return (
      <p className="mb-3">
        <strong className="font-medium">Animata Pro</strong> · {status ?? "Active"}
        {view.periodEndsAt ? ` · renews or ends ${formatDate(view.periodEndsAt)}` : ""}
      </p>
    );
  }
  return (
    <>
      <p className="mb-3">
        {view.status ? `Your Pro licence: ${status}.` : "You don't have Animata Pro yet."}
      </p>
      {view.canBuy ? (
        <form method="post" action="/checkout">
          <Button>Get Animata Pro</Button>
        </form>
      ) : view.needsVerifiedEmail ? (
        <Muted>
          To buy Pro, sign out and sign in with an email link, which confirms your address.
        </Muted>
      ) : (
        <Muted>Checkout is not open yet.</Muted>
      )}
    </>
  );
}

function TokenTable({ view, now }: { view: AccountView; now: Date }) {
  if (!view.tokens.length) {
    return (
      <p className="rounded-[14px] border border-dashed border-border p-6 text-muted-foreground">
        No tokens yet. Create one for each computer or agent that installs Pro components.
      </p>
    );
  }
  return (
    <>
      <table className="w-full border-collapse">
        <thead>
          <tr className="text-[13px] text-muted-foreground">
            <th className={cell}>Name</th>
            <th className={cn(cell, "max-sm:hidden")}>Created</th>
            <th className={cn(cell, "max-sm:hidden")}>Expires</th>
            <th className={cell}>Last used</th>
            <th className={cell}>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {view.tokens.map((t) => (
            <tr key={t.id}>
              <td className={cell}>
                {t.name}{" "}
                <span className="font-mono text-[13px] text-muted-foreground">…{t.hint}</span>
              </td>
              <td className={cn(cell, "max-sm:hidden")}>{formatDate(t.created_at)}</td>
              <td className={cn(cell, "max-sm:hidden")}>
                {t.expires_at ? formatDate(t.expires_at) : "Never"}
              </td>
              <td className={cell}>{relative(t.last_used_at, now)}</td>
              <td className={cn(cell, "text-right")}>
                <a href={`/tokens/${t.id}/revoke`} className={linkClass}>
                  Revoke
                </a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Muted className="mt-3 text-[13px]">
        {view.tokens.length} of {view.maxTokens} tokens.
      </Muted>
    </>
  );
}

function TokensSection({ view, now }: { view: AccountView; now: Date }) {
  return (
    <section>
      <Subtitle>Tokens</Subtitle>
      <Muted>
        A token lets the shadcn CLI and coding agents install Pro components. Make one per device or
        tool, so you can revoke one without touching the rest.
      </Muted>
      <form method="post" action="/tokens" className="mb-4 flex flex-wrap items-center gap-2">
        <Input
          name="name"
          placeholder="Name, like MacBook or Claude Code"
          required
          maxLength={60}
          aria-label="Token name"
          className={cn(fieldClass, "w-auto min-w-0 flex-[1_1_220px]")}
        />
        <select name="expires" aria-label="Expires" className={cn(fieldClass, "text-foreground")}>
          <option value="never">Never expires</option>
          <option value="90">90 days</option>
          <option value="30">30 days</option>
        </select>
        <Button>Create token</Button>
      </form>
      <TokenTable view={view} now={now} />
    </section>
  );
}

export function AccountPage({
  shell,
  view,
  now = new Date(),
}: {
  shell: Shell;
  view: AccountView;
  now?: Date;
}) {
  return (
    <Layout title="Account" shell={shell}>
      <section className="mb-10">
        <Title>Account</Title>
        {view.error ? <ErrorText>{view.error}</ErrorText> : null}
        {view.notice ? (
          <p className="mb-3 rounded-[10px] bg-muted px-3 py-2">{view.notice}</p>
        ) : null}
        <LicenceSection view={view} />
        {view.canManageBilling ? (
          <form method="post" action="/billing">
            <Button variant="secondary">Invoices and billing</Button>
          </form>
        ) : null}
      </section>
      {view.pro ? <TokensSection view={view} now={now} /> : null}
    </Layout>
  );
}

function CopyBlock({ id, text }: { id: string; text: string }) {
  return (
    <div className="mb-3 flex items-start gap-2 rounded-[10px] bg-muted py-2 pr-2 pl-3">
      <pre
        id={id}
        className="my-1 flex-1 font-mono text-[13px] leading-5 break-all whitespace-pre-wrap"
      >
        {text}
      </pre>
      {/* A plain label, so the copy script can swap the text. */}
      <Button variant="secondary" size="sm" data-copy={id}>
        <span>Copy</span>
      </Button>
    </div>
  );
}

export function TokenCreatedPage({
  shell,
  name,
  token,
}: {
  shell: Shell;
  name: string;
  token: string;
}) {
  const registry = `"registries": {
  "@animata-pro": {
    "url": "${shell.site}/pro/r/{name}.json",
    "headers": { "Authorization": "Bearer \${ANIMATA_PRO_TOKEN}" }
  }
}`;
  const code = "rounded-md bg-muted px-1 font-mono text-[13px]";
  return (
    <Layout title="Token created" shell={shell}>
      <section>
        <Title>Token created: {name}</Title>
        <p className="mb-3">
          Copy it now. For your safety it is shown only once; if you lose it, revoke it and make a
          new one.
        </p>
        <CopyBlock id="token" text={token} />
        <Subtitle>Set it up</Subtitle>
        <p className="mb-2">
          1. Add it to <code className={code}>.env.local</code> in your project (keep that file out
          of git):
        </p>
        <CopyBlock id="envline" text={`ANIMATA_PRO_TOKEN=${token}`} />
        <p className="mb-2">
          2. Add the Pro registry to <code className={code}>components.json</code>:
        </p>
        <CopyBlock id="registry" text={registry} />
        <p className="mb-2">3. Install a Pro component, for example:</p>
        <CopyBlock id="install" text="npx shadcn@latest add @animata-pro/background-molten-light" />
        <Button asChild className="mt-4">
          <a href="/">Done</a>
        </Button>
      </section>
    </Layout>
  );
}

export function RevokePage({
  shell,
  token,
}: {
  shell: Shell;
  token: { id: string; name: string; hint: string };
}) {
  return (
    <Layout title="Revoke token" shell={shell}>
      <Narrow>
        <Title>Revoke {token.name}?</Title>
        <p className="mb-4">
          Anything using the token ending{" "}
          <span className="font-mono text-[13px]">…{token.hint}</span> will stop installing Pro
          components right away. This can't be undone.
        </p>
        <form method="post" action={`/tokens/${token.id}/revoke`} className="flex gap-2">
          <Button variant="secondary" className="text-destructive">
            Revoke token
          </Button>
          <Button asChild variant="secondary">
            <a href="/">Cancel</a>
          </Button>
        </form>
      </Narrow>
    </Layout>
  );
}

export function MessagePage({
  shell,
  title,
  message,
}: {
  shell: Shell;
  title: string;
  message: string;
}) {
  return (
    <Layout title={title} shell={shell}>
      <Narrow>
        <Title>{title}</Title>
        <p className="mb-3">{message}</p>
        <a href="/" className={linkClass}>
          Back to your account
        </a>
      </Narrow>
    </Layout>
  );
}

/**
 * The checkout page on the pay host. With a transaction in the URL, the payment script opens its
 * checkout. Without one, the page says what Animata Pro is and what it costs.
 */
export function PayPage({
  shell,
  clientToken,
  environment,
  accountOrigin,
  paying,
}: {
  shell: Shell;
  clientToken: string;
  environment: string;
  accountOrigin: string;
  paying: boolean;
}) {
  if (!paying) return <OfferPage shell={shell} accountOrigin={accountOrigin} />;
  return (
    <Layout
      title="Checkout"
      shell={shell}
      scripts={["https://cdn.paddle.com/paddle/v2/paddle.js", "/pay.js"]}
    >
      <div
        id="pay"
        data-token={clientToken}
        data-environment={environment}
        data-account={accountOrigin}
      >
        <Narrow>
          <Title>Animata Pro checkout</Title>
          <Muted>Opening the secure checkout…</Muted>
          <Muted>
            Orders are processed by Paddle, our Merchant of Record. Full refund within{" "}
            {legalConfig.refundDays} days.
          </Muted>
          <a href={`${accountOrigin}/`} className={linkClass}>
            Back to your account
          </a>
        </Narrow>
      </div>
    </Layout>
  );
}

function OfferPage({ shell, accountOrigin }: { shell: Shell; accountOrigin: string }) {
  return (
    <Layout title="Animata Pro" shell={shell} scripts={["/slats.js"]} wide>
      <h1 className="mt-4 mb-7 max-w-[15em] text-[32px] leading-9 font-semibold tracking-[-0.03em] text-balance sm:text-[44px] sm:leading-12">
        Sixteen animated backgrounds, sold as source code.
      </h1>
      <Slats />
      <div className="mt-5 grid gap-x-12 gap-y-8 text-[15px] leading-[22px] md:grid-cols-[1.15fr_1fr]">
        <section>
          <h2 className="mb-2 text-[28px] leading-[34px] font-semibold tracking-[-0.02em]">
            Animata Pro is {proOffer.price}, once.
          </h2>
          <p className="mb-5 max-w-[46ch] text-muted-foreground">
            A digital product: you install the code in your own project with a personal token, and
            nothing is shipped. {proOffer.priceNote} Paddle, our Merchant of Record, processes the
            order.
          </p>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button asChild className="h-11 px-5 text-[15px]">
              <a href={`${accountOrigin}/`}>Go to your account</a>
            </Button>
            <a
              href={`${shell.site}/pro`}
              className="py-3 text-foreground underline decoration-1 underline-offset-[3px] hover:text-muted-foreground"
            >
              See them move
            </a>
          </p>
        </section>
        <ul className="space-y-2">
          {proOffer.includes.map((line) => (
            <li key={line}>{line}</li>
          ))}
          <li>Full refund within {legalConfig.refundDays} days, no reason needed</li>
        </ul>
      </div>
    </Layout>
  );
}
