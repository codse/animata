import { createFileRoute, Outlet } from "@tanstack/react-router";
import { BlogShell } from "@/components/blog-shell";

export const Route = createFileRoute("/_main/blog")({
  component: () => (
    <BlogShell>
      <Outlet />
    </BlogShell>
  ),
});
