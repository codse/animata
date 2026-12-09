import { createFileRoute } from "@tanstack/react-router";
import { loadBrowse } from "../../../lib/browse-loader";
import { BrowseView } from "../../../lib/browse-route";

export const Route = createFileRoute("/_main/sections/$category")({
  loader: ({ params }) => loadBrowse("sections", params.category),
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: BrowsePage,
});

function BrowsePage() {
  return <BrowseView data={Route.useLoaderData()} />;
}
