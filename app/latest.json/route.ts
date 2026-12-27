import { getLatestComponents } from "@/lib/latest-components";

export const dynamic = "force-static";

/** The newest components, served as a static file so only the pages that list them load it. */
export function GET() {
  return Response.json(getLatestComponents());
}
