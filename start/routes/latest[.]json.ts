import { createFileRoute } from "@tanstack/react-router";
import { getLatestComponents } from "@/lib/latest-components";

/** The newest components, prerendered as a static file so only the pages that list them load it. */
export const Route = createFileRoute("/latest.json")({
  server: { handlers: { GET: () => Response.json(getLatestComponents()) } },
});
