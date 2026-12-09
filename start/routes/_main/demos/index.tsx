import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_GROUP, DEFAULT_ITEM, libraryDemoHref } from "@/app/demo/demos";

/** Only sends visitors to the first demo. */
export const Route = createFileRoute("/_main/demos/")({
  beforeLoad: () => {
    throw redirect({
      href:
        DEFAULT_GROUP && DEFAULT_ITEM
          ? libraryDemoHref(DEFAULT_GROUP, DEFAULT_ITEM)
          : "/components",
    });
  },
});
