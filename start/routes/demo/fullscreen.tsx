import { createFileRoute, redirect } from "@tanstack/react-router";
import { DEFAULT_GROUP, DEFAULT_ITEM, itemHref } from "@/app/demo/demos";

export const Route = createFileRoute("/demo/fullscreen")({
  beforeLoad: () => {
    if (DEFAULT_GROUP && DEFAULT_ITEM)
      throw redirect({ href: `${itemHref(DEFAULT_GROUP, DEFAULT_ITEM)}?fullscreen=1` });
  },
  component: () => null,
});
