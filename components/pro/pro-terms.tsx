import { legalConfig } from "@/config/legal";

/** What a purchase includes. The darker words are the list, for anyone who only skims. */
export function ProTerms() {
  return (
    <p className="pro-page-offer">
      You get <strong>the full source</strong> of every Pro component, and{" "}
      <strong>everything added later</strong>. Use it in <strong>unlimited projects</strong>, yours
      or a client’s, and install with <strong>the shadcn CLI or your coding agent</strong>. Each
      license covers <strong>one person</strong>, with{" "}
      <strong>{legalConfig.refundDays} days to get a full refund</strong>, no reason needed.
    </p>
  );
}
