import { Urbanist } from "next/font/google";

/** Brand wordmark: the "animata." label beside the logo mark (sidebar, home bar, footer). */
export const brandFont = Urbanist({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-urbanist",
  display: "swap",
});

export { brandLabelClassName } from "@/lib/brand-label";
