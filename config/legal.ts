/**
 * Who sells Animata Pro and on what terms. The Terms, Privacy and Refund pages and the Pro
 * pricing section all read this file, so the seller's details and the offer change in one place.
 */
export const legalConfig = {
  /** The seller's legal name, exactly as on the payment provider account. */
  legalName: "Codse Tech Private Limited",
  /** Shown as "<legalName>, trading as Animata". */
  tradingName: "Animata",
  /** Registered address, one line per entry. */
  address: ["Phoolbari, Pokhara", "Nepal"],
  /** Company or business registration number, if there is one. */
  registrationNumber: "211986/075/076",
  /** Courts and law that govern the Terms. */
  governingLaw: "Nepal",
  /** Where buyers and readers write to. */
  email: "hello@animata.design",
  /** Date shown at the top of each policy. Bump it on every change. */
  updated: "2026-12-25",
  /** Days after purchase in which any order can be refunded, no reason needed. */
  refundDays: 14,
};

/** The Animata Pro offer shown on /pro. */
export const proOffer = {
  /** Shown as the price, in US dollars. */
  price: "$79",
  /** The launch offer, or an empty string once the launch price ends (then set price to $159). */
  launchNote: "Launch price. It goes up to $159 after launch.",
  /** Set to true once checkout takes orders. Until then /pro says buying opens soon. */
  checkoutOpen: false,
  /** Shown under "Buying opens soon". */
  soonNote: "$79 at launch, $159 after.",
  /** Pro is a one-time purchase. */
  billing: "one-time",
  /** One line under the price. */
  priceNote: "Prices in US dollars. Sales tax or VAT is added at checkout where it applies.",
  /** What a purchase includes. */
  includes: [
    "Source code of every Pro component, for React and Tailwind CSS",
    "Install with the shadcn CLI, or let your coding agent install with your token",
    "Lifetime access, including new Pro components and updates",
    "Use in unlimited personal and commercial projects, including client work",
    "One licence covers one person",
  ],
  /** The same terms as `includes`, as short pairs for /pro. Change both together. */
  terms: [
    { title: "The full source", detail: "Every Pro component, for React and Tailwind CSS" },
    { title: "Everything added later", detail: "Lifetime access to new components and updates" },
    { title: "Unlimited projects", detail: "Personal, commercial and client work" },
    {
      title: "Two ways to install",
      detail: "The shadcn CLI, or your coding agent with your token",
    },
    { title: "One person", detail: "Each licence covers one person" },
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
