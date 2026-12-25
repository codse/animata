/** The checkout page, rendered on the server with the site's own components and theme. */
import type { ReactNode } from "react";
import { BrandLockup } from "@/components/brand-lockup";
import { Button } from "@/components/ui/button";
import { legalConfig, proOffer } from "@/config/legal";
import { cn } from "@/lib/utils";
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

function Title({ children }: { children: ReactNode }) {
  return <h1 className="mb-3 text-[24px] leading-8 font-medium tracking-[-0.01em]">{children}</h1>;
}

function Muted({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("mb-3 text-muted-foreground", className)}>{children}</p>;
}

const Narrow = ({ children }: { children: ReactNode }) => (
  <section className="max-w-[400px]">{children}</section>
);

const linkClass = "text-[hsl(var(--link))] underline-offset-4 hover:underline";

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
