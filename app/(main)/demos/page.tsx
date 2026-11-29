import { redirect } from "next/navigation";

import { DEFAULT_GROUP, DEFAULT_ITEM, libraryDemoHref } from "@/app/demo/demos";

export default function LibraryDemosPage() {
  if (DEFAULT_GROUP && DEFAULT_ITEM) redirect(libraryDemoHref(DEFAULT_GROUP, DEFAULT_ITEM));
  redirect("/components");
}
