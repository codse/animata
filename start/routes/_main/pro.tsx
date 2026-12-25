import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { LegalLinks } from "@/components/legal-page";
import { ProPrice } from "@/components/pro/pro-price";
import { ProProgress } from "@/components/pro/pro-progress";
import { ProScreens } from "@/components/pro/pro-screens";
import { ProBadge } from "@/components/pro-badge";
import { Button } from "@/components/ui/button";
import { legalConfig, proOffer } from "@/config/legal";
import { proInProgress } from "@/config/pro";
import { siteConfig } from "@/config/site";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";
import { fetchStaticData, readsStaticData } from "../../lib/static-data";
import { getProPage, type ProPageData } from "../../server/pro";
import "@/components/pro-page.css";

const head = metadataToHead(
  createPageMetadata({
    title: "Animata Pro",
    description:
      "One payment for every Animata Pro component: animated React backgrounds with full source code, and everything added later.",
    path: "/pro",
  }),
);

const CONFIG = `{
  "registries": {
    "@animata-pro": {
      "url": "https://animata.design/pro/r/{name}.json",
      "headers": { "Authorization": "Bearer \${ANIMATA_PRO_TOKEN}" }
    }
  }
}`;

export const Route = createFileRoute("/_main/pro")({
  loader: () => (readsStaticData ? fetchStaticData<ProPageData>("pro", "") : getProPage()),
  head: () => head,
  component: ProPage,
});

function ProPage() {
  const { items } = Route.useLoaderData();
  // The install line shows a real item: /docs/<category>/<name> becomes <category>-<name>.
  const example = items[0]?.href.split("/").slice(-2).join("-") ?? "<category>-<name>";
  const kind = items.every((item) => item.href.startsWith("/docs/background/"))
    ? "animated backgrounds"
    : "animated components";
  // A build without the Pro files has no list, so it names no number.
  const today =
    items.length > 0 ? `${items.length} ${kind} for React today` : "Animated components for React";
  return (
    <main id="main-content" className="pro-page">
      <header className="pro-page-header">
        <p className="pro-page-name">
          Animata <ProBadge />
        </p>
        <h1>
          Buy once, get every <br />
          Pro component we make
        </h1>
        <p className="pro-page-lead">
          {today}, with the full source code. Add them with the shadcn CLI, or let your coding agent
          do it.
        </p>
        <Buy>
          <strong>
            {proOffer.price}, {proOffer.billing}
          </strong>
          <span>{proOffer.checkoutOpen ? proOffer.launchNote : "Buying opens soon."}</span>
        </Buy>
      </header>

      {items.length > 0 && (
        <section aria-labelledby="in-pro-today">
          <ProScreens items={items} />
        </section>
      )}

      {proInProgress.length > 0 && (
        <section aria-labelledby="in-progress">
          <h2 id="in-progress">In progress</h2>
          <p className="pro-page-note">
            These are working prototypes, not part of Pro today. Each one joins Pro when it’s
            finished, and every Pro licence includes it then.
          </p>
          <ProProgress />
        </section>
      )}

      <section id="pricing" className="pro-page-pricing" aria-labelledby="pricing-title">
        <div>
          <ProPrice id="pricing-title" price={proOffer.price} billing={proOffer.billing} />
          <p className="pro-page-once">One-time payment for every Pro component</p>
          <Buy>
            {proOffer.checkoutOpen ? (
              proOffer.launchNote
            ) : (
              <>
                <strong>Buying opens soon</strong>
                <span>{proOffer.soonNote}</span>
              </>
            )}
          </Buy>
        </div>
        <dl>
          {proOffer.terms.map(({ title, detail }) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
        <div className="pro-page-terms">
          <p>
            {proOffer.priceNote} Full refund within {legalConfig.refundDays} days, no reason needed.
            Orders are processed by Paddle, our Merchant of Record.
          </p>
          <LegalLinks />
        </div>
      </section>

      <section id="setup" className="pro-page-setup" aria-labelledby="setup-title">
        <h2 id="setup-title">Set up your token</h2>
        <ol>
          <li>
            Add the Pro registry to <code>components.json</code>:
            <pre className="pro-page-code">
              <code>{CONFIG}</code>
            </pre>
          </li>
          <li>
            Put your token in <code>.env.local</code> as <code>ANIMATA_PRO_TOKEN</code>. Keep it out
            of git.
          </li>
          <li>
            Install any Pro component by name. Your coding agent can run the same line.
            <pre className="pro-page-code">
              <code>npx shadcn@latest add @animata-pro/{example}</code>
            </pre>
          </li>
        </ol>
      </section>
    </main>
  );
}

/** The way to an account, where Pro is bought, with a note beside it. */
function Buy({ children }: { children: ReactNode }) {
  return (
    <div className="pro-page-buy">
      <Button asChild size="lg">
        <a href={`${siteConfig.accountUrl}/`}>
          {proOffer.checkoutOpen ? "Get Pro" : "Create your account"}
        </a>
      </Button>
      <p>{children}</p>
    </div>
  );
}
