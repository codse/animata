/**
 * Who sells Animata Pro and on what terms. The Terms, Privacy and Refund pages and the Pro
 * pricing section all read this file, so the seller's details and the offer change in one place.
 *
 * TODO before going live: replace every value in square brackets.
 */
export const legalConfig = {
  /** The seller's legal name, exactly as on the payment provider account. */
  legalName: "[Legal business name]",
  /** Shown as "<legalName>, trading as Animata". */
  tradingName: "Animata",
  /** Registered address, one line per entry. */
  address: ["[Street address]", "[City, postcode]", "[Country]"],
  /** Company or business registration number, if there is one. */
  registrationNumber: "[Registration number]",
  /** Courts and law that govern the Terms. */
  governingLaw: "[Country]",
  /** Where buyers and readers write to. */
  email: "hello@animata.design",
  /** Date shown at the top of each policy. Bump it on every change. */
  updated: "2026-12-14",
  /** Days after purchase in which any order can be refunded, no reason needed. */
  refundDays: 14,
};

/** The Animata Pro offer shown on /pro. */
export const proOffer = {
  /** Shown as the price. */
  price: "[$ price]",
  /** "one-time" for lifetime access, or "per year" for a yearly licence. */
  billing: "[one-time or per year]",
  /** One line under the price. */
  priceNote: "[Prices in USD. Sales tax or VAT is added at checkout where it applies.]",
  /** What a purchase includes. */
  includes: [
    "Source code of every Pro component, for React and Tailwind CSS",
    "Install with the shadcn CLI, or let your coding agent install with your token",
    "New Pro components and updates [for as long as your licence is active]",
    "Use in unlimited personal and commercial projects, including client work",
    "One licence covers one person",
  ],
};

export const legalPages = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refunds", label: "Refunds" },
] as const;

/** Paddle's own pages that our policies point to. */
export const paddleLinks = {
  buyerTerms: "https://www.paddle.com/legal/buyer-terms",
  privacy: "https://www.paddle.com/legal/privacy",
  orderHelp: "https://paddle.net",
};
