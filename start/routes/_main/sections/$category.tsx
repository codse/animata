import { createFileRoute } from "@tanstack/react-router";
import { BrowseView, loadBrowse } from "../../../lib/browse-route";

export const Route = createFileRoute("/_main/sections/$category")({
  loader: ({ params }) => loadBrowse("sections", params.category),
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: () => <BrowseView data={Route.useLoaderData()} />,
});
