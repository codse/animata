import Link from "next/link";
import type { ReactNode } from "react";

import { legalConfig, legalPages } from "@/config/legal";
import { cn } from "@/lib/utils";
import "@/components/legal-page.css";

/** Terms, Privacy and Refunds: one column of plain text in the site's own type. */
export function LegalPage({
  title,
  path,
  children,
}: {
  title: string;
  path: (typeof legalPages)[number]["href"];
  children: ReactNode;
}) {
  return (
    <main id="main-content" className="legal-page">
      <header className="legal-page-header">
        <h1>{title}</h1>
        <p>
          Last updated <time dateTime={legalConfig.updated}>{formatDate(legalConfig.updated)}</time>
        </p>
      </header>
      <article className="legal-page-body">{children}</article>
      <LegalLinks current={path} className="legal-page-links" />
    </main>
  );
}

/** The seller's name and address, as one block. */
export function SellerAddress() {
  return (
    <address className="legal-page-address">
      {legalConfig.legalName}
      {legalConfig.address.map((line) => (
        <span key={line}>{line}</span>
      ))}
      <span>Company registration number {legalConfig.registrationNumber}</span>
      <a href={`mailto:${legalConfig.email}`}>{legalConfig.email}</a>
    </address>
  );
}

/** Terms · Privacy · Refunds, for footers and the sidebar. */
export function LegalLinks({
  current,
  className,
  onLinkClick,
}: {
  current?: string;
  className?: string;
  onLinkClick?: () => void;
}) {
  return (
    <nav aria-label="Legal" className={cn("legal-links", className)}>
      {legalPages.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={current === href ? "page" : undefined}
          onClick={onLinkClick}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function formatDate(iso: string) {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}
