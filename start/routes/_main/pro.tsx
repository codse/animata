import { createFileRoute } from "@tanstack/react-router";
import { LegalLinks } from "@/components/legal-page";
import { ProBadge } from "@/components/pro-badge";
import { legalConfig, proOffer } from "@/config/legal";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";
import "@/components/pro-page.css";

const head = metadataToHead(
  createPageMetadata({
    title: "Animata Pro",
    description: "Pricing for Animata Pro. It isn't on sale yet.",
    path: "/pro",
  }),
);

export const Route = createFileRoute("/_main/pro")({
  head: () => head,
  component: ProPage,
});

/** Pricing only: the token setup and component list arrive with the rest of Pro. */
function ProPage() {
  return (
    <main id="main-content" className="pro-page">
      <header className="pro-page-header">
        <h1>
          Animata <ProBadge />
        </h1>
        <p>Animata Pro isn't on sale yet. This is what it will cost and include.</p>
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
    </main>
  );
}
