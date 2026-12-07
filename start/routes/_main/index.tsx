import { createFileRoute } from "@tanstack/react-router";
import { getHomeStats } from "@/app/(main)/_landing/get-home-stats";
import HomePage from "@/app/(main)/_landing/home-page";
import { homePageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(homePageMetadata);

export const Route = createFileRoute("/_main/")({
  head: () => head,
  component: () => <HomePage stats={getHomeStats()} />,
});
