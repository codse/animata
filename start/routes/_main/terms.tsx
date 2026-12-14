import { createFileRoute } from "@tanstack/react-router";
import Link from "next/link";
import { LegalPage, SellerAddress } from "@/components/legal-page";
import { legalConfig as legal, paddleLinks } from "@/config/legal";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "Terms of Service | Animata",
    description: "The terms for using animata.design and for buying and using Animata Pro.",
    path: "/terms",
  }),
);

export const Route = createFileRoute("/_main/terms")({
  head: () => head,
  component: TermsPage,
});

function TermsPage() {
  return (
    <LegalPage title="Terms of Service" path="/terms">
      <h2 id="who">1. Who we are</h2>
      <p>
        Animata (animata.design, account.animata.design and pay.animata.design) is run by{" "}
        <strong>{legal.legalName}</strong>, trading as {legal.tradingName} ("we", "us"). When you
        use the site or buy Animata Pro, your agreement is with {legal.legalName}.
      </p>
      <SellerAddress />

      <h2 id="acceptance">2. Accepting these terms</h2>
      <p>
        By using the site, creating an account or buying Animata Pro, you agree to these terms. If
        you use Animata for a company, you agree for that company. If you do not agree, please do
        not use the site.
      </p>

      <h2 id="free">3. Free components</h2>
      <p>
        The free components are open source. Their use is governed by the MIT licence in the{" "}
        <a href="https://github.com/codse/animata/blob/main/LICENSE.md">Animata repository</a>, not
        by section 5 below.
      </p>

      <h2 id="pro">4. Animata Pro</h2>
      <p>
        Animata Pro is a digital product: the source code of the Pro components, delivered through
        the site and a private component registry. Anyone can preview Pro components on the site. A
        purchase gives you an account with access to their source code and a personal token to
        install them with the shadcn CLI or a coding agent. We deliver nothing physical and no
        services performed by people.
      </p>

      <h2 id="licence">5. Your Pro licence</h2>
      <p>
        When you buy Animata Pro, we grant you a non-exclusive, non-transferable licence to use the
        Pro components as set out here. One licence is for one person.
      </p>
      <h3>You may</h3>
      <ul>
        <li>Use the Pro components in unlimited personal and commercial projects.</li>
        <li>Use them in work you do for clients, and hand that work over to your clients.</li>
        <li>Change the code in any way and combine it with your own.</li>
        <li>Sell or give away products built with them, such as websites and apps.</li>
        <li>Let your own coding agents and tools install components with your token.</li>
      </ul>
      <h3>You may not</h3>
      <ul>
        <li>
          Resell, share, sublicense or give away the Pro source code on its own, or as part of a
          component library, UI kit, template, theme or design tool that others could use to build
          their own products.
        </li>
        <li>
          Publish the Pro source code where others can copy it apart from your product, such as a
          public repository of the components themselves.
        </li>
        <li>Share your account or token with other people.</li>
        <li>Use the Pro components to make a product that competes with Animata.</li>
      </ul>
      <p>
        Code you installed while your licence was active stays licensed to you under these terms,
        unless your purchase is refunded or your licence ends under section 11.
      </p>

      <h2 id="accounts">6. Accounts and tokens</h2>
      <p>
        You can sign in with GitHub or with a link sent to your email address. Keep your tokens
        secret: anyone with a token can install Pro components as you. You can revoke a token at any
        time from your account. We may revoke a token we believe is exposed or misused, and we limit
        how many requests a token can make each hour.
      </p>

      <h2 id="payment">7. Prices and payment</h2>
      <p>
        Our order process is run by our online reseller <strong>Paddle.com</strong>. Paddle is the
        Merchant of Record for all our orders. Paddle provides all customer service inquiries and
        handles returns. Paddle's <a href={paddleLinks.buyerTerms}>Buyer Terms</a> apply to your
        purchase.
      </p>
      <p>
        Prices are shown on the <Link href="/pro">Pro page</Link> and at checkout. Paddle adds sales
        tax or VAT where it applies and shows the final amount before you pay. [If Pro is sold
        yearly: your licence renews automatically each year at the price shown at renewal until you
        cancel. You can cancel at any time from the link in your receipt or from your account, and
        you keep access until the end of the year you paid for.]
      </p>

      <h2 id="refunds">8. Refunds</h2>
      <p>
        You can get a full refund within {legal.refundDays} days of purchase, for any reason. See
        our <Link href="/refunds">Refund Policy</Link>.
      </p>

      <h2 id="use">9. Acceptable use</h2>
      <p>You must not use the site, your account or the registry to:</p>
      <ul>
        <li>break the law, or help anyone else break it;</li>
        <li>commit fraud, send spam or pretend to be someone else;</li>
        <li>infringe anyone's intellectual property or other rights;</li>
        <li>
          interfere with the site's security or working, including by spreading malware, probing or
          testing for weaknesses without our permission, getting around access controls or rate
          limits, or scraping the Pro source code;
        </li>
        <li>overload the site or the registry with automated requests.</li>
      </ul>

      <h2 id="ip">10. Ownership</h2>
      <p>
        We, or our licensors, own the site, the Animata name and the Pro components, including their
        code, designs and previews. Buying Pro gives you a licence to use the components, not
        ownership of them. Everything you build with them stays yours.
      </p>

      <h2 id="ending">11. Suspension and ending</h2>
      <p>
        You can stop using Animata and delete your account at any time. We may suspend or end your
        account or licence if you seriously or repeatedly break these terms, if a payment is not
        made or is reversed, or if your use puts the site, other people or us at risk of security
        problems or fraud. Where it is reasonable, we will tell you first and give you a chance to
        put things right. When a licence ends, you must stop using Pro code you have not already
        shipped in a product.
      </p>

      <h2 id="service">12. The service</h2>
      <p>
        We work to keep the site and the registry running, but we cannot promise they will always be
        available or free of errors. We may add, change or retire components. The components are
        provided "as is": test them in your own product before you rely on them.
      </p>

      <h2 id="liability">13. Liability</h2>
      <p>
        To the extent the law allows, we are not liable for indirect or consequential losses, such
        as lost profits or data, and our total liability to you is limited to the amount you paid us
        in the 12 months before the claim. Nothing in these terms limits any rights you have as a
        consumer that cannot be limited by contract.
      </p>

      <h2 id="changes">14. Changes</h2>
      <p>
        We may update these terms. We will change the date at the top of this page and, for changes
        that matter to buyers, email account holders before they take effect. Using the site after a
        change means you accept the new terms.
      </p>

      <h2 id="law">15. Law</h2>
      <p>
        These terms are governed by the laws of {legal.governingLaw}, and the courts of{" "}
        {legal.governingLaw} can settle disputes about them, without taking away any right you have
        to bring a claim where you live.
      </p>

      <h2 id="contact">16. Contact</h2>
      <p>
        Questions about these terms: <a href={`mailto:${legal.email}`}>{legal.email}</a>. Questions
        about an order or a payment: <a href={paddleLinks.orderHelp}>paddle.net</a>.
      </p>
    </LegalPage>
  );
}
