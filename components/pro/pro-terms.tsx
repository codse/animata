import { legalConfig, proOffer } from "@/config/legal";

const terms = [
  ...proOffer.terms,
  {
    title: `${legalConfig.refundDays} days to decide`,
    detail: "Full refund, no reason needed",
  },
];

/** What a purchase includes. Text only: the bar under the price is the section's one drawing. */
export function ProTerms() {
  return (
    <dl>
      {terms.map(({ title, detail }) => (
        <div key={title}>
          <dt>{title}</dt>
          <dd>{detail}</dd>
        </div>
      ))}
    </dl>
  );
}
