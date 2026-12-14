import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { legalConfig as legal, paddleLinks } from "@/config/legal";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "Refund Policy | Animata",
    description: `Animata Pro purchases can be refunded in full within ${legal.refundDays} days, for any reason.`,
    path: "/refunds",
  }),
);

export const Route = createFileRoute("/_main/refunds")({
  head: () => head,
  component: RefundsPage,
});

function RefundsPage() {
  return (
    <LegalPage title="Refund Policy" path="/refunds">
      <p>
        If Animata Pro is not right for you, you can get a full refund within{" "}
        <strong>{legal.refundDays} days</strong> of your purchase. You do not need to give a reason.
      </p>

      <h2 id="how">How to ask for a refund</h2>
      <p>
        Our orders are processed by Paddle, our Merchant of Record, so Paddle handles refunds. To
        ask for one:
      </p>
      <ul>
        <li>
          go to <a href={paddleLinks.orderHelp}>paddle.net</a>, find your order with the email
          address you used at checkout and choose to request a refund, or
        </li>
        <li>
          reply to your receipt email, or write to us at{" "}
          <a href={`mailto:${legal.email}`}>{legal.email}</a> and we will arrange it with Paddle.
        </li>
      </ul>
      <p>
        Refunds go back to the payment method you used. Paddle usually processes them within a few
        days; your bank may take longer to show the money in your account.
      </p>

      <h2 id="after">After a refund</h2>
      <p>
        Your Pro licence ends and your tokens stop working. Please remove Pro code you have not
        already shipped in a product.
      </p>

      <h2 id="renewals">Renewals</h2>
      <p>
        [If Pro is sold yearly: each renewal is a new purchase, and the same {legal.refundDays}-day
        refund applies to it. You can cancel at any time to stop the next renewal.]
      </p>

      <h2 id="rights">Your other rights</h2>
      <p>
        This policy does not affect any rights you have under consumer law where you live, or under
        Paddle's <a href={paddleLinks.buyerTerms}>Buyer Terms</a>. See also our{" "}
        <Link href="/terms">Terms of Service</Link>.
      </p>
    </LegalPage>
  );
}
