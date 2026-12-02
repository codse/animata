import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { DEFAULT_GROUP, DEFAULT_ITEM, libraryDemoHref } from "@/app/demo/demos";

/** Only redirects to the first demo. */
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default function LibraryDemosPage() {
  if (DEFAULT_GROUP && DEFAULT_ITEM) redirect(libraryDemoHref(DEFAULT_GROUP, DEFAULT_ITEM));
  redirect("/components");
}
