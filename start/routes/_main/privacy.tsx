import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, SellerAddress } from "@/components/legal-page";
import { legalConfig as legal, paddleLinks } from "@/config/legal";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "Privacy Policy | Animata",
    description: "What personal data Animata collects, why, who we share it with and your rights.",
    path: "/privacy",
  }),
);

export const Route = createFileRoute("/_main/privacy")({
  head: () => head,
  component: PrivacyPage,
});

const DATA = [
  {
    what: "Visits",
    data: "Pages viewed, the site or link that brought you here, clicks on ads and links, errors, browser and device type, approximate location from your IP address",
    why: "To understand how the site is used, fix problems and count ad views",
    basis: "Legitimate interests",
  },
  {
    what: "Newsletter",
    data: "Email address, where you signed up",
    why: "To send release emails you asked for",
    basis: "Consent (you can unsubscribe from any email)",
  },
  {
    what: "Account",
    data: "Name, email address, profile picture and GitHub user id if you sign in with GitHub, sign-in times, IP address and browser of each session",
    why: "To sign you in, keep your account secure and give you Pro access",
    basis: "Contract",
  },
  {
    what: "Pro tokens",
    data: "Token name, a one-way hash of the token, when it was created and last used, request counts",
    why: "To let you install Pro components and stop misuse",
    basis: "Contract, legitimate interests",
  },
  {
    what: "Pro installs",
    data: "Which Pro components your account installs or opens the source of, when, how often and with which token",
    why: "To help you with your components, see which ones are used and stop shared accounts",
    basis: "Contract, legitimate interests",
  },
  {
    what: "Purchases",
    data: "Paddle customer and order ids, what you bought, licence status and dates, and the Pro component and site or link that led you to buy. Paddle collects your payment details; we never see your card",
    why: "To give and manage your Pro licence, handle refunds, keep records and learn what leads to sales",
    basis: "Contract, legal obligation, legitimate interests",
  },
  {
    what: "Messages",
    data: "What you write to us and your email address",
    why: "To answer you",
    basis: "Legitimate interests",
  },
];

function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" path="/privacy">
      <p>
        This policy explains what personal data we collect on animata.design and its subdomains,
        why, and what you can do about it.
      </p>

      <h2 id="controller">Who is responsible</h2>
      <p>
        {legal.legalName}, trading as {legal.tradingName}, is the controller of your personal data.
        For any privacy question or request, write to{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>.
      </p>
      <SellerAddress />

      <h2 id="data">What we collect and why</h2>
      <p>You can browse the site and use the free components without an account. We collect:</p>
      <table className="legal-page-table">
        <thead>
          <tr>
            <th scope="col">What</th>
            <th scope="col">Data</th>
            <th scope="col">Why, and legal basis</th>
          </tr>
        </thead>
        <tbody>
          {DATA.map((row) => (
            <tr key={row.what}>
              <td>{row.what}</td>
              <td>{row.data}</td>
              <td>
                {row.why}. <em>{row.basis}.</em>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>We do not sell your personal data, and we do not use it for automated decisions.</p>

      <h2 id="sharing">Who we share it with</h2>
      <p>We use these providers, who process data for us under their own security commitments:</p>
      <ul>
        <li>
          <strong>Paddle</strong> (Paddle.com Market Ltd), our Merchant of Record, which runs
          checkout, payments, tax, invoices and refunds. Paddle is a separate controller for the
          data it collects at checkout; see{" "}
          <a href={paddleLinks.privacy}>Paddle's privacy policy</a>.
        </li>
        <li>
          <strong>Cloudflare</strong>, which hosts the site, the account service and its database.
        </li>
        <li>
          <strong>PostHog</strong>, for site analytics. It also counts new accounts, checkouts,
          purchases, refunds and Pro installs, without your name, email address or account id.
        </li>
        <li>
          <strong>Carbon Ads</strong> (BuySellAds), which shows the ad on some pages. The ad is
          loaded from their servers, which see your IP address and browser.
        </li>
        <li>
          <strong>Plunk</strong>, which sends our newsletter and sign-in emails.
        </li>
        <li>
          <strong>GitHub</strong>, if you choose to sign in with GitHub.
        </li>
      </ul>
      <p>
        We may also share data with professional advisers, and with authorities when the law
        requires it.
      </p>

      <h2 id="transfers">International transfers</h2>
      <p>
        Some providers store or process data outside your country, including in the United States.
        Where data leaves the UK or the European Economic Area, we rely on adequacy decisions or the
        standard contractual clauses those providers offer.
      </p>

      <h2 id="retention">How long we keep it</h2>
      <ul>
        <li>Analytics events: up to 12 months.</li>
        <li>Newsletter: until you unsubscribe.</li>
        <li>
          Account, tokens and Pro installs: until you delete your account. Sessions expire after 30
          days.
        </li>
        <li>
          Purchase records: as long as tax and accounting law requires, usually up to 7 years.
        </li>
        <li>Messages: up to 2 years after the conversation ends.</li>
      </ul>

      <h2 id="cookies">Cookies and local storage</h2>
      <ul>
        <li>
          <strong>Sign-in</strong>: account.animata.design sets a session cookie when you sign in.
          It is needed for your account to work and is never shared with animata.design. Two more
          cookies tell animata.design only that you are signed in and whether you have Pro, so it
          can show you source code and leave out its Pro ads.
        </li>
        <li>
          <strong>Analytics</strong>: PostHog stores an anonymous id in a cookie and local storage
          to tell visits apart. Your browser also remembers the last site or link that brought you
          here for 30 days, the last Pro ad you pressed for 7 days, and the last Pro component you
          opened until you close the tab.
        </li>
        <li>
          <strong>Pro sales</strong>: when you press a button to get Pro, a cookie keeps that
          component, that site or link, that ad and the button for 7 days, so we know what leads to
          sales.
        </li>
        <li>
          <strong>Preferences</strong>: your theme and similar choices are kept in your browser's
          local storage.
        </li>
        <li>
          <strong>Ads</strong>: the Carbon ad may use its own storage under its own policy.
        </li>
      </ul>
      <p>You can block or clear cookies in your browser. The site works without analytics.</p>

      <h2 id="rights">Your rights</h2>
      <p>
        Depending on where you live, you can ask us to give you a copy of your data, correct it,
        delete it, limit or object to how we use it, or move it to another service. Where we rely on
        consent, you can withdraw it at any time. Write to{" "}
        <a href={`mailto:${legal.email}`}>{legal.email}</a>; we answer within one month. You can
        also complain to your local data protection authority.
      </p>

      <h2 id="security">Security</h2>
      <p>
        We protect your data with encryption in transit, access controls and limits on who can see
        it. We store only a one-way hash of each Pro token, and sign-in cookies stay on the account
        subdomain.
      </p>

      <h2 id="children">Children</h2>
      <p>Animata is not meant for children under 16, and we do not knowingly collect their data.</p>

      <h2 id="changes">Changes</h2>
      <p>
        We will update the date at the top of this page when we change this policy, and tell account
        holders by email about changes that matter.
      </p>
    </LegalPage>
  );
}
