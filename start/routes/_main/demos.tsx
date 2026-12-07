import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DemoFrame } from "@/components/demo-frame";

/** The frame lives in this layout, so moving between demos never reloads it. */
export const Route = createFileRoute("/_main/demos")({
  component: () => (
    <>
      <DemoFrame />
      <Outlet />
    </>
  ),
});
