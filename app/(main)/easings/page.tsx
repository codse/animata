import { createPageMetadata } from "@/lib/metadata";

import { EasingsPlayground } from "./easings-playground";

export const metadata = createPageMetadata({
  title: "Easings | Animata",
  description:
    "See how a sheet, toast, menu and dialog should move, change the curve or spring by hand, and copy it as CSS, Tailwind, Motion, GSAP or an AI prompt.",
  path: "/easings",
  keywords: ["easing", "cubic-bezier", "spring animation", "CSS linear() easing", "easing editor"],
});

export default function EasingsPage() {
  return <EasingsPlayground />;
}
