import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalLinks } from "@/components/legal-page";
import { ProBadge } from "@/components/pro-badge";
import { legalConfig, proOffer } from "@/config/legal";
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
      "Pro components sit beside the free ones, with live previews for everyone. Their source installs with a Pro token, for you and your coding agent.",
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
  return (
    <main id="main-content" className="pro-page">
      <header className="pro-page-header">
        <h1>
          Animata <ProBadge />
        </h1>
        <p>
          Pro components sit beside the free ones, with live previews for everyone. Their source
          installs with a Pro token, for you and your coding agent.
        </p>
        <p className="pro-page-actions">
          <a href={`${siteConfig.accountUrl}/`}>Get Pro or sign in</a>
        </p>
      </header>

      <section id="pricing" className="pro-page-section pro-page-pricing">
        <h2>Pricing</h2>
        <p className="pro-page-price">
          <strong>{proOffer.price}</strong> <span>{proOffer.billing}</span>
        </p>
        {proOffer.launchNote ? <p>{proOffer.launchNote}</p> : null}
        <p>{proOffer.priceNote}</p>
        <ul className="pro-page-includes">
          {proOffer.includes.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <p className="pro-page-fineprint">
          Full refund within {legalConfig.refundDays} days, no reason needed. Orders are processed
          by Paddle, our Merchant of Record.
        </p>
        <LegalLinks className="pro-page-legal" />
      </section>

      <section id="setup" className="pro-page-section">
        <h2>Set up your token</h2>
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

      {items.length > 0 && (
        <section className="pro-page-section">
          <h2>
            Pro components <span className="pro-page-count">{items.length}</span>
          </h2>
          <ul className="pro-page-list">
            {items.map((item) => (
              <li key={item.href}>
                <Link to={item.href}>{item.title}</Link>
                <span>{item.description}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
