import { createFileRoute } from "@tanstack/react-router";
import { NotFoundPage } from "@/components/not-found-page";
import { notFoundMetadata } from "@/lib/metadata";
import { metadataToHead } from "../lib/metadata-to-head";

/** The static 404 page the host serves for unknown paths. */
export const Route = createFileRoute("/404")({
  head: () => metadataToHead(notFoundMetadata),
  component: NotFoundPage,
});
