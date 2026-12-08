import { createFileRoute } from "@tanstack/react-router";
import { loadBrowse } from "../../../lib/browse-loader";
import { BrowseView } from "../../../lib/browse-route";

export const Route = createFileRoute("/_main/sections/")({
  loader: () => loadBrowse("sections"),
  head: ({ loaderData }) => loaderData?.head ?? {},
  component: () => <BrowseView data={Route.useLoaderData()} />,
});
