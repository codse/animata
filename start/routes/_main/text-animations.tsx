import { createFileRoute } from "@tanstack/react-router";
import TextAnimationsGallery from "@/app/(main)/text-animations/text-animations-gallery";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "Text Animations | Animata",
    description:
      "Browse twenty keynote-style React text animations — soft blur reveals, per-character rises, mask reveals, and kinetic builds. Lazy-mounted previews with copy-paste Tailwind CSS code.",
    path: "/text-animations",
    keywords: ["text animation", "React text effects", "keynote typography", "animated headings"],
  }),
);

export const Route = createFileRoute("/_main/text-animations")({
  head: () => head,
  component: TextAnimationsGallery,
});
