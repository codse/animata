/** Account pages, rendered on the server. */
import type { ComponentProps, ReactNode } from "react";
import { BrandLockup } from "@/components/brand-lockup";
import { legalConfig, proOffer } from "@/config/legal";
import { cn } from "@/lib/utils";
import {
  LINK_SECONDS,
  LINKS_PER_HOUR,
  linkTimeLeft,
  mailboxesFor,
  RESEND_SECONDS,
  type SentLink,
} from "../sent-link.ts";
import { field, focusRing, inkPill, Submit, softPill, textLink } from "./controls.tsx";
import { formatDate, lastUsed } from "./format.ts";
import { MailIcon } from "./mail-icons.tsx";
import { slotsFrom, tokenSlots } from "./slots.ts";
import { SLAT_COUNT, SlatThumb, TenSlats } from "./ten-slats.tsx";

/** Where the page sits: the docs site to link home to, the account host when the page is elsewhere,
 * and who is signed in. */
export type Shell = { site: string; email?: string; account?: string };

/** The site's policies, linked from every page here, checkout included. */
export const LEGAL = [
  ["Terms", "/terms"],
  ["Privacy", "/privacy"],
  ["Refunds", "/refunds"],
] as const;

const LINK_MINUTES = LINK_SECONDS / 60;

const small = "text-[15px] leading-5";

function Layout({
  title,
  shell,
  slats,
  children,
}: {
  title: string;
  shell: Shell;
  slats: ReactNode;
  children: ReactNode;
}) {
  return (
    <html lang="en" className="account">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="noindex" />
        <title>{`${title} · Animata`}</title>
        <link rel="stylesheet" href="/app.css" />
        {/* Blocking on purpose: it sets the dark class before the first paint. */}
        <script src="/theme.js" />
        <script src="/app.js" defer />
      </head>
      <body className="bg-background text-[17px] leading-[26px] font-medium text-foreground antialiased [font-family:var(--font-brand)]">
        {/* One column for the bar, the slats, the text and the footer. */}
        <div className="mx-auto flex min-h-dvh max-w-[672px] flex-col px-4">
          <header className="flex h-16 shrink-0 items-center gap-[9px] sm:h-19">
            <a
              href={shell.site}
              className={cn("rounded-[2px] text-[21px] text-foreground no-underline", focusRing)}
            >
              <BrandLockup />
            </a>
            <span className="text-muted-foreground" aria-hidden="true">
              /
            </span>
            <a
              href={`${shell.account ?? ""}/`}
              className={cn("rounded-[2px] text-foreground no-underline", focusRing)}
            >
              Account
            </a>
            {shell.email ? (
              <form
                method="post"
                action="/sign-out"
                className={cn("ml-auto flex min-w-0 items-center gap-4", small)}
              >
                <span className="truncate text-muted-foreground max-sm:hidden">{shell.email}</span>
                <Submit busy="Signing out…" className={cn(textLink, "shrink-0")}>
                  Sign out
                </Submit>
              </form>
            ) : null}
          </header>
          <main className="flex-1 pb-14">
            {slats}
            {children}
            {/* Says what a pressed button is doing, for screen readers. */}
            <span role="status" data-busy-status="" className="sr-only" />
          </main>
          <footer className={cn("flex gap-5 pb-7", small)}>
            {LEGAL.map(([label, path]) => (
              <a
                key={path}
                href={`${shell.site}${path}`}
                className={cn(
                  "rounded-[2px] text-muted-foreground no-underline hover:text-foreground",
                  focusRing,
                )}
              >
                {label}
              </a>
            ))}
          </footer>
        </div>
      </body>
    </html>
  );
}

function Title({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-[36px] leading-[38px] font-semibold tracking-[-0.035em] text-balance wrap-anywhere sm:text-[44px] sm:leading-[46px]">
      {children}
    </h1>
  );
}

function Subtitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="mt-10 mb-1 text-[24px] leading-[30px] font-semibold tracking-[-0.02em]">
      {children}
    </h2>
  );
}

function Text({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("mt-2.5 text-pretty", className)} {...props} />;
}

function ErrorText({ className, ...props }: ComponentProps<"p">) {
  return <p role="alert" className={cn("text-destructive", small, className)} {...props} />;
}

const Strong = ({ children }: { children: ReactNode }) => (
  <strong className="font-semibold wrap-anywhere">{children}</strong>
);

/** The page's actions, side by side while they fit. */
const Actions = ({ children }: { children: ReactNode }) => (
  <div className="mt-[22px] flex flex-wrap items-center gap-x-[22px] gap-y-3.5">{children}</div>
);

const GitHubForm = ({ className }: { className?: string }) => (
  <form method="post" action="/sign-in/github">
    <Submit busy="Opening GitHub…" className={cn(inkPill, className)}>
      Continue with GitHub
    </Submit>
  </form>
);

/** Sends a link to an address the page already knows. */
function SendLinkForm({
  email,
  cooldown,
  children,
  className,
}: {
  email: string;
  /** Seconds until the page script lets the button be pressed again. */
  cooldown?: number;
  children: ReactNode;
  className: string;
}) {
  return (
    <form method="post" action="/sign-in/email">
      <input type="hidden" name="email" value={email} />
      <Submit busy="Sending…" className={className} data-cooldown={cooldown || undefined}>
        {children}
        {cooldown ? (
          <span
            data-wait=""
            hidden
            className="ml-2.5 rounded-full bg-background px-2 text-[13px] leading-6 tabular-nums"
          />
        ) : null}
      </Submit>
    </form>
  );
}

/** Why the visitor is on the sign-in page, when it isn't simply to sign in. */
export type SignInProblem =
  | { kind: "email"; message: string; value: string }
  | { kind: "github" | "used" | "expired" | "other" };

const SIGN_IN_TEXT = {
  buying: [
    "Sign in to buy Animata Pro",
    "Pro belongs to your account. Checkout opens right after.",
  ],
  start: ["Sign in to Animata", "For Animata Pro and your install tokens."],
  github: ["GitHub didn’t finish", "Nothing was changed. Try again."],
  used: ["That link was already used", "Each link signs you in once. Ask for a new one."],
  expired: [
    "Your link has run out",
    `A link works for ${LINK_MINUTES} minutes. Ask for a new one.`,
  ],
  other: ["Sign-in didn’t finish", "Nothing was changed. Try again."],
} as const;

export function SignInPage({
  shell,
  github,
  email,
  problem,
  buying = false,
}: {
  shell: Shell;
  github: boolean;
  email: boolean;
  problem?: SignInProblem;
  /** They pressed Get Pro, so the checkout follows. */
  buying?: boolean;
}) {
  const start = buying ? "buying" : "start";
  const kind = !problem || problem.kind === "email" ? start : problem.kind;
  const wrong = problem?.kind === "email" ? problem : null;
  const [title, text] = SIGN_IN_TEXT[kind];
  const linkGone = kind === "used" || kind === "expired";
  // After a dead link, the email form is the way on, so it comes first and alone.
  const showGitHub = github && !(linkGone && email);
  return (
    <Layout
      title={title}
      shell={shell}
      slats={
        <TenSlats
          label={linkGone ? "No minutes left on this link" : "Ten strips of Animata Pro components"}
          down={slotsFrom(linkGone ? 0 : SLAT_COUNT, SLAT_COUNT)}
        />
      }
    >
      <div className="grid gap-x-10 gap-y-[22px] sm:grid-cols-[minmax(0,1fr)_288px]">
        <div>
          <Title>{title}</Title>
          <Text className="text-muted-foreground">{text}</Text>
        </div>
        <div className="grid content-start gap-2.5">
          {showGitHub ? <GitHubForm className="w-full" /> : null}
          {showGitHub && email ? (
            <p className="text-center leading-5 text-muted-foreground">or</p>
          ) : null}
          {email ? (
            <form method="post" action="/sign-in/email" className="grid gap-2.5">
              <label htmlFor="email" className={cn("text-muted-foreground", small)}>
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                enterKeyHint="send"
                placeholder="you@example.com"
                required
                maxLength={254}
                defaultValue={wrong?.value}
                // biome-ignore lint/a11y/noAutofocus: after a mistake, the cursor is back where it can be fixed.
                autoFocus={wrong ? true : undefined}
                aria-invalid={wrong ? true : undefined}
                aria-describedby={wrong ? "email-error" : undefined}
                className={field}
              />
              {wrong ? <ErrorText id="email-error">{wrong.message}</ErrorText> : null}
              <Submit busy="Sending…" className={linkGone ? inkPill : softPill}>
                {linkGone ? "Email me a new link" : "Email me a sign-in link"}
              </Submit>
            </form>
          ) : null}
          {!github && !email ? <ErrorText>Sign-in is not set up yet.</ErrorText> : null}
        </div>
      </div>
    </Layout>
  );
}

const minutesText = (minutes: number) => (minutes === 1 ? "1 minute" : `${minutes} minutes`);

/** After a link was asked for: how long it still works, and what to do when it doesn't arrive. */
export function LinkSentPage({
  shell,
  link,
  now = Date.now(),
}: {
  shell: Shell;
  link: SentLink;
  now?: number;
}) {
  const left = linkTimeLeft(link.at, now);
  const minutes = Math.ceil(left / 60_000);
  const other = (
    <a href="/" className={textLink}>
      Use a different email
    </a>
  );
  if (!minutes) {
    return (
      <Layout
        title="Your link has run out"
        shell={shell}
        slats={<TenSlats label="No minutes left on this link" down={slotsFrom(0, SLAT_COUNT)} />}
      >
        <Title>Your link has run out</Title>
        <Text>
          The one we sent to <Strong>{link.email}</Strong> was good for {LINK_MINUTES} minutes.
        </Text>
        <Actions>
          <SendLinkForm email={link.email} className={inkPill}>
            Send a new link
          </SendLinkForm>
          {other}
        </Actions>
      </Layout>
    );
  }
  const again = link.sends > 1;
  const cooldown = Math.ceil((link.at + RESEND_SECONDS * 1000 - now) / 1000);
  const title = again ? "Sent again" : "Check your email";
  const time = <span data-minutes="">{minutesText(minutes)}</span>;
  return (
    <Layout
      title={title}
      shell={shell}
      slats={
        <TenSlats
          minutes
          label={`${minutesText(minutes)} left on this link`}
          down={slotsFrom(minutes, SLAT_COUNT)}
        />
      }
    >
      <div data-link-left={left}>
        <Title>{title}</Title>
        {again ? (
          <Text>
            A new link is on its way to <Strong>{link.email}</Strong>. Use the newest one; it works
            for {time}. If it isn’t there, look in spam.
          </Text>
        ) : (
          <Text>
            We sent a sign-in link to <Strong>{link.email}</Strong>. It works once, for the next{" "}
            {time}.
          </Text>
        )}
        <Actions>
          <SendLinkForm
            email={link.email}
            cooldown={Math.min(RESEND_SECONDS, Math.max(0, cooldown))}
            className={inkPill}
          >
            Resend
          </SendLinkForm>
          {other}
        </Actions>
        <p className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 text-[15px] leading-5 text-muted-foreground">
          Open
          {mailboxesFor(link.email).map(({ name, url }) => (
            <a
              key={name}
              href={url}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[2px] text-muted-foreground no-underline hover:text-foreground",
                focusRing,
              )}
            >
              <MailIcon name={name} />
              {name}
            </a>
          ))}
        </p>
      </div>
    </Layout>
  );
}

/** Too many links were asked for, either to one address or from one network. */
export function TooManyLinksPage({
  shell,
  github,
  scope,
}: {
  shell: Shell;
  github: boolean;
  scope: "email" | "network";
}) {
  const title =
    scope === "email"
      ? `${LINKS_PER_HOUR === 5 ? "Five" : LINKS_PER_HOUR} links is the limit for an hour`
      : "Too many links from your network";
  return (
    <Layout
      title={title}
      shell={shell}
      slats={<TenSlats label="No links left this hour" down={slotsFrom(0, SLAT_COUNT)} />}
    >
      <Title>{title}</Title>
      <Text>
        {scope === "email" ? "Look for the newest one in your inbox or spam. " : ""}
        You can ask for another in an hour{github ? ", or sign in with GitHub now" : ""}.
      </Text>
      <Actions>
        {github ? <GitHubForm /> : null}
        {scope === "email" ? (
          <a href="/" className={textLink}>
            Use a different email
          </a>
        ) : null}
      </Actions>
    </Layout>
  );
}

type TokenView = {
  id: string;
  name: string;
  hint: string;
  created_at: string;
  expires_at: string | null;
  last_used_at: string | null;
};

export type AccountView = {
  email: string;
  pro: boolean;
  status: string | null;
  periodEndsAt: string | null;
  canBuy: boolean;
  /** Signed in with an address the account hasn't confirmed, which can't buy. */
  needsVerifiedEmail: boolean;
  /** Whether a sign-in link, which confirms the address, can be sent. */
  canEmail: boolean;
  canManageBilling: boolean;
  tokens: TokenView[];
  maxTokens: number;
  userId: string;
  /** Something that went wrong with what was just asked for. */
  error?: string;
  /** The checkout couldn't be opened. */
  checkoutFailed?: boolean;
  /** Back from a paid checkout whose payment event hasn't arrived yet. */
  paying?: boolean;
};

const STATUS_TEXT: Record<string, string> = {
  active: "Active",
  trialing: "Trial",
  past_due: "Payment due: your card will be tried again",
  paused: "Paused",
  canceled: "Ended",
  refunded: "Refunded",
};

/** How many slats stand for tokens: one each, up to a full row. */
const tokenSlats = (max: number) => Math.min(max, SLAT_COUNT);

/** The row for an account: a slat is down for each token, and for each one the limit leaves out. */
function TokenSlats({ tokens, max }: { tokens: TokenView[]; max: number }) {
  return (
    <TenSlats
      label={`${Math.max(0, max - tokens.length)} of ${max} tokens left`}
      down={
        new Set([
          ...tokenSlots(tokens, tokenSlats(max)).values(),
          ...slotsFrom(tokenSlats(max), SLAT_COUNT),
        ])
      }
    />
  );
}

const FullRow = () => <TenSlats label="Ten strips of Animata Pro components" />;

function NoProPage({ shell, view }: { shell: Shell; view: AccountView }) {
  const seeIt = (className: string) => (
    <a href={`${shell.site}/pro`} className={className}>
      See what’s in it
    </a>
  );
  const checkout = (label: string) => (
    <form method="post" action="/checkout">
      <Submit busy="Opening checkout…" className={inkPill}>
        {label}
      </Submit>
    </form>
  );
  const page = (title: string, text: ReactNode, actions: ReactNode) => (
    <Layout title={title} shell={shell} slats={<FullRow />}>
      <Title>{title}</Title>
      <Text>{text}</Text>
      {actions ? <Actions>{actions}</Actions> : null}
      {view.error ? <ErrorText className="mt-5">{view.error}</ErrorText> : null}
      {view.canManageBilling ? <BillingForm className="mt-5" /> : null}
    </Layout>
  );
  if (view.paying) {
    return page(
      "Your payment is being confirmed",
      <span role="status">
        <span data-paying={view.userId}>
          It takes a few seconds, and this page updates by itself. The receipt comes by email.
        </span>
        <span data-paying-slow="" hidden>
          This is taking longer than usual. You don’t need to pay again. Write to{" "}
          <a href={`mailto:${legalConfig.email}`} className={textLink}>
            {legalConfig.email}
          </a>{" "}
          with your receipt if it isn’t here in an hour.
        </span>
      </span>,
      null,
    );
  }
  if (view.checkoutFailed) {
    return page(
      "Checkout didn’t start",
      "Nothing was charged. Try again in a minute.",
      <>
        {checkout("Try again")}
        <a href="/" className={textLink}>
          Not now
        </a>
      </>,
    );
  }
  if (view.needsVerifiedEmail) {
    return page(
      "Confirm your email first",
      <>
        Pro belongs to your address, and <Strong>{view.email}</Strong> isn’t confirmed yet.{" "}
        {view.canEmail
          ? "Open the link we send and you can buy it."
          : "Confirm it on GitHub, then sign in again."}
      </>,
      view.canEmail ? (
        <SendLinkForm email={view.email} className={inkPill}>
          Email me a link
        </SendLinkForm>
      ) : null,
    );
  }
  if (!view.canBuy) {
    return page(
      "Pro isn’t on sale yet",
      "Checkout hasn’t opened. Your account is ready for when it does.",
      seeIt(inkPill),
    );
  }
  const offer = `Every Pro component as source code, and every one we add later. ${proOffer.price}, once.`;
  return page(
    view.status ? "Your Animata Pro has ended" : "You don’t have Animata Pro yet",
    view.status ? `Licence: ${STATUS_TEXT[view.status] ?? view.status}. ${offer}` : offer,
    <>
      {checkout("Get Animata Pro")}
      {seeIt(textLink)}
    </>,
  );
}

const BillingForm = ({ className }: { className?: string }) => (
  <form method="post" action="/billing" className={className}>
    <Submit busy="Opening billing…" className={textLink}>
      Invoices and billing
    </Submit>
  </form>
);

function TokenList({ view, now }: { view: AccountView; now: Date }) {
  const left = Math.max(0, view.maxTokens - view.tokens.length);
  if (!view.tokens.length)
    return (
      <Text className="text-muted-foreground">No tokens yet. You can have {view.maxTokens}.</Text>
    );
  const slots = tokenSlots(view.tokens, tokenSlats(view.maxTokens));
  return (
    <>
      <ul className="m-0 list-none p-0">
        {view.tokens.map((token) => (
          <li
            key={token.id}
            className="flex items-center gap-3 border-b border-border py-2.5 sm:gap-4"
          >
            <SlatThumb slot={slots.get(token.id) ?? 0} />
            <div className="min-w-0 flex-1">
              <Strong>{token.name}</Strong>{" "}
              <span className="text-muted-foreground">…{token.hint}</span>
              <span className={cn("block text-muted-foreground", small)}>
                {lastUsed(token.last_used_at, now)}
                {token.expires_at ? `, expires ${formatDate(token.expires_at)}` : ""}
              </span>
            </div>
            <a
              href={`/tokens/${token.id}/revoke`}
              aria-label={`Revoke ${token.name}`}
              className={textLink}
            >
              Revoke
            </a>
          </li>
        ))}
      </ul>
      <Text className="text-muted-foreground">
        {left} of {view.maxTokens} left.
      </Text>
    </>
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
  if (!view.pro) return <NoProPage shell={shell} view={view} />;
  // A purchase is for good. A subscription has a state and an end date.
  const licence =
    view.status === "active" && !view.periodEndsAt
      ? "Paid once, active for good."
      : `${STATUS_TEXT[view.status ?? ""] ?? view.status ?? "Active"}${
          view.periodEndsAt ? `, renews or ends ${formatDate(view.periodEndsAt)}` : ""
        }.`;
  return (
    <Layout
      title="Account"
      shell={shell}
      slats={<TokenSlats tokens={view.tokens} max={view.maxTokens} />}
    >
      <Title>Animata Pro is yours</Title>
      <div className="mt-2.5 flex flex-wrap gap-x-1.5">
        <p>{licence}</p>
        {view.canManageBilling ? <BillingForm /> : null}
      </div>
      <section>
        <Subtitle>Tokens</Subtitle>
        <Text className="mt-0 text-muted-foreground">
          A token lets the shadcn CLI and coding agents install Pro components. Make one per device
          or tool, so you can revoke one without touching the rest.
        </Text>
        <form
          method="post"
          action="/tokens"
          className="mt-[18px] mb-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_160px_auto]"
        >
          <input
            name="name"
            placeholder="Name, like MacBook"
            required
            maxLength={60}
            autoComplete="off"
            aria-label="Token name"
            className={cn(field, "max-sm:col-span-full")}
          />
          <select name="expires" aria-label="Expires" className={field}>
            <option value="never">Never expires</option>
            <option value="90">90 days</option>
            <option value="30">30 days</option>
          </select>
          <Submit busy="Creating…" className={inkPill}>
            Create token
          </Submit>
        </form>
        {view.error ? <ErrorText className="mb-2">{view.error}</ErrorText> : null}
        <TokenList view={view} now={now} />
      </section>
    </Layout>
  );
}

function CopyBlock({ id, text, label }: { id: string; text: string; label: string }) {
  return (
    <div className="mt-2.5 flex items-start gap-2 rounded-[12px] bg-muted py-2 pr-2 pl-4">
      <pre
        id={id}
        className="min-w-0 flex-1 py-[7px] text-[16px] leading-[22px] wrap-anywhere whitespace-pre-wrap [font-family:inherit]"
      >
        {text}
      </pre>
      <button
        type="button"
        data-copy={id}
        aria-label={`Copy ${label}`}
        className={cn(
          softPill,
          "h-9 bg-[hsl(var(--shade-hover))] px-4 text-[15px] hover:bg-[hsl(var(--shade-strong))]",
        )}
      >
        Copy
      </button>
      <span role="status" data-copy-status={id} className="sr-only" />
    </div>
  );
}

export function TokenCreatedPage({
  shell,
  name,
  token,
  tokens,
  maxTokens,
}: {
  shell: Shell;
  name: string;
  token: string;
  /** Null when they couldn't be counted. */
  tokens: TokenView[] | null;
  maxTokens: number;
}) {
  const registry = `"registries": {
  "@animata-pro": {
    "url": "${shell.site}/pro/r/{name}.json",
    "headers": { "Authorization": "Bearer \${ANIMATA_PRO_TOKEN}" }
  }
}`;
  return (
    <Layout
      title="Token created"
      shell={shell}
      slats={tokens ? <TokenSlats tokens={tokens} max={maxTokens} /> : <FullRow />}
    >
      <Title>{name} has its token</Title>
      <Text>Copy it now. It is shown only once; if you lose it, revoke it and make a new one.</Text>
      <CopyBlock id="token" text={token} label="the token" />
      <Subtitle>Set it up</Subtitle>
      <Text>Add it to .env.local in your project, and keep that file out of git.</Text>
      <CopyBlock id="envline" text={`ANIMATA_PRO_TOKEN=${token}`} label="the .env.local line" />
      <Text className="mt-5">Then add the Pro registry to components.json.</Text>
      <CopyBlock id="registry" text={registry} label="the registry" />
      <Text className="mt-5">Install a Pro component, for example Aurora.</Text>
      <CopyBlock
        id="install"
        text="npx shadcn@latest add @animata-pro/background-aurora"
        label="the install command"
      />
      <Actions>
        <a href="/" className={inkPill}>
          Done
        </a>
      </Actions>
    </Layout>
  );
}

export function RevokePage({
  shell,
  token,
  tokens,
  maxTokens,
}: {
  shell: Shell;
  token: TokenView;
  tokens: TokenView[];
  maxTokens: number;
}) {
  return (
    <Layout
      title="Revoke token"
      shell={shell}
      slats={<TokenSlats tokens={tokens} max={maxTokens} />}
    >
      <Title>Revoke {token.name}?</Title>
      <Text>
        Anything using the token ending <Strong>…{token.hint}</Strong> stops installing Pro
        components right away. This can’t be undone.
      </Text>
      <Actions>
        <form method="post" action={`/tokens/${token.id}/revoke`}>
          <Submit busy="Revoking…" className={cn(softPill, "text-destructive")}>
            Revoke token
          </Submit>
        </form>
        <a href="/" className={textLink}>
          Keep it
        </a>
      </Actions>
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
    <Layout title={title} shell={shell} slats={<FullRow />}>
      <Title>{title}</Title>
      <Text>{message}</Text>
      <Actions>
        <a href={`${shell.account ?? ""}/`} className={inkPill}>
          Back to your account
        </a>
      </Actions>
    </Layout>
  );
}
