import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DocsSidebarNav } from "@/components/sidebar-nav";
import { ScrollArea } from "@/components/ui/scroll-area";
import { blogSidebarNav } from "@/config/blog";

export const Route = createFileRoute("/_main/blog")({
  component: () => (
    <div className="border-b border-border">
      <div className="container flex-1 items-start md:grid md:grid-cols-[220px_minmax(0,1fr)] md:gap-4 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
        <aside className="fixed top-[6.25rem] z-30 -ml-2 hidden h-[calc(100vh-6.25rem)] w-full shrink-0 md:sticky md:block">
          <ScrollArea className="h-full py-6 pr-6 lg:py-8">
            <DocsSidebarNav items={blogSidebarNav} variant="plain" />
          </ScrollArea>
        </aside>
        <Outlet />
      </div>
    </div>
  ),
});
