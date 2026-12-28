import { createFileRoute } from "@tanstack/react-router";
import { EasingsPlayground } from "@/app/(main)/easings/easings-playground";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "Easings | Animata",
    description:
      "See how a sheet, toast, menu and dialog should move, change the curve or spring by hand, and copy it as CSS, Tailwind, Motion or an AI prompt.",
    path: "/easings",
    keywords: [
      "easing",
      "cubic-bezier",
      "spring animation",
      "CSS linear() easing",
      "easing editor",
    ],
  }),
);

export const Route = createFileRoute("/_main/easings")({
  head: () => head,
  component: EasingsPlayground,
});
