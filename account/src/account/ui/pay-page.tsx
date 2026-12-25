/** The checkout page, rendered on the server with the same type and controls as the account pages. */
import type { ReactNode } from "react";
import { BrandLockup } from "@/components/brand-lockup";
import { legalConfig, proOffer } from "@/config/legal";
import { cn } from "@/lib/utils";
import { focusRing, inkPill, textLink } from "./controls.tsx";
import { LEGAL, type Shell } from "./pages.tsx";
import { Slats } from "./slats/slats.tsx";

function Layout({
  title,
  shell,
  scripts,
  wide = false,
  children,
}: {
  title: string;
  shell: Shell;
  scripts: string[];
  /** For a page with a full-width picture: a 1104px column in place of 640px. */
  wide?: boolean;
  children: ReactNode;
}) {
  const column = cn("mx-auto w-full px-4", wide ? "max-w-[1136px]" : "max-w-[672px]");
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
        {scripts.map((src) => (
          <script key={src} src={src} defer />
        ))}
      </head>
      <body className="min-h-dvh bg-background text-[17px] leading-[26px] font-medium text-foreground antialiased [font-family:var(--font-brand)]">
        <header className={cn(column, "flex h-16 items-center gap-[9px] sm:h-19")}>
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
        </header>
        <main className={cn(column, "pt-4 pb-14")}>{children}</main>
        <footer className={cn(column, "flex gap-5 pb-7 text-[15px] leading-5")}>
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
      </body>
    </html>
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
        <h1 className="text-[36px] leading-[38px] font-semibold tracking-[-0.035em] text-balance sm:text-[44px] sm:leading-[46px]">
          Animata Pro checkout
        </h1>
        <p role="status" className="mt-2.5 mb-5 text-pretty">
          <span data-opening="" className="inline-flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent motion-reduce:animate-none"
            />
            Opening the secure checkout…
          </span>
          <span data-failed="" hidden>
            The checkout couldn’t open. If you block content, allow it on this page and reload.
            Otherwise go back to your account, which shows whether you have Pro.
          </span>
        </p>
        <p className="mb-5 max-w-[46ch] text-muted-foreground">
          Orders are processed by Paddle, our Merchant of Record. Full refund within{" "}
          {legalConfig.refundDays} days.
        </p>
        <a href={`${accountOrigin}/`} className={textLink}>
          Back to your account
        </a>
      </div>
    </Layout>
  );
}

function OfferPage({ shell, accountOrigin }: { shell: Shell; accountOrigin: string }) {
  return (
    <Layout title="Animata Pro" shell={shell} scripts={["/slats.js"]} wide>
      <h1 className="mt-4 mb-7 max-w-[15em] text-[36px] leading-[38px] font-semibold tracking-[-0.035em] text-balance sm:text-[44px] sm:leading-[46px]">
        Sixteen animated backgrounds, sold as source code.
      </h1>
      <Slats />
      <div className="mt-5 grid gap-x-12 gap-y-8 md:grid-cols-[1.15fr_1fr]">
        <section>
          <h2 className="mb-2 text-[28px] leading-[34px] font-semibold tracking-[-0.02em]">
            Animata Pro is {proOffer.price}, once.
          </h2>
          <p className="mb-5 max-w-[46ch] text-muted-foreground">
            A digital product: software (React component source code) that you install in your own
            project with a personal token. Nothing is shipped. {proOffer.priceNote} Paddle, our
            Merchant of Record, processes the order.
          </p>
          <p className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a href={`${accountOrigin}/`} className={inkPill}>
              Go to your account
            </a>
            <a href={`${shell.site}/pro`} className={textLink}>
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
