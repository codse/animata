import { createFileRoute } from "@tanstack/react-router";
import { DemoFrame } from "@/app/frame/demo-frame";

/**
 * One component demo on a bare, transparent canvas: `/frame?id=<category>-<name>--<demo>`.
 * The social preview image script screenshots this page.
 */
export const Route = createFileRoute("/frame")({
  head: () => ({
    meta: [{ title: "Demo frame | Animata" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: DemoFrame,
});
