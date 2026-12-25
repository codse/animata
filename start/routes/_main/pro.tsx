import { createFileRoute } from "@tanstack/react-router";
import { LegalLinks } from "@/components/legal-page";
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
        <div className="pro-page-buy">
          <GetPro />
          <p>
            <strong>
              {proOffer.price}, {proOffer.billing}
            </strong>
            {proOffer.launchNote ? <span>{proOffer.launchNote}</span> : null}
          </p>
        </div>
      </header>

      {items.length > 0 && (
        <section aria-labelledby="in-pro-today">
          <h2 id="in-pro-today">In Pro today</h2>
          <ProScreens items={items} />
        </section>
      )}

      {proInProgress.length > 0 && (
        <section aria-labelledby="in-progress">
          <h2 id="in-progress">In progress</h2>
          <p className="pro-page-note">
            These are working prototypes, not part of Pro today. Each one joins Pro when it’s
            finished, and a licence you buy now already covers it.
          </p>
          <ProProgress />
        </section>
      )}

      <section id="pricing" className="pro-page-pricing" aria-labelledby="pricing-title">
        <div>
          <h2 id="pricing-title">
            {proOffer.price}, {proOffer.billing}
          </h2>
          {proOffer.launchNote ? <p>{proOffer.launchNote}</p> : null}
          <p>{proOffer.priceNote}</p>
          <p>
            Full refund within {legalConfig.refundDays} days, no reason needed. Orders are processed
            by Paddle, our Merchant of Record.
          </p>
          <GetPro />
          <LegalLinks className="pro-page-legal" />
        </div>
        <ul>
          {proOffer.includes.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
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

function GetPro() {
  return (
    <Button asChild size="lg">
      <a href={`${siteConfig.accountUrl}/`}>Get Pro</a>
    </Button>
  );
}
