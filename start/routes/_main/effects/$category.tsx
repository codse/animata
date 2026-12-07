import { createFileRoute } from "@tanstack/react-router";
import { BrowseView, loadBrowse } from "../../../lib/browse-route";

export const Route = createFileRoute("/_main/effects/$category")({
  loader: ({ params }) => loadBrowse("effects", params.category),
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: () => <BrowseView data={Route.useLoaderData()} />,
});
