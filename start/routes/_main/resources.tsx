import { createFileRoute } from "@tanstack/react-router";
import { ResourcesShell } from "@/components/resources/resources-shell";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "Resources",
    description: "Galleries and tools we use while building Animata.",
    path: "/resources",
  }),
);

export const Route = createFileRoute("/_main/resources")({
  head: () => head,
  component: ResourcesShell,
});
