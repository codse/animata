import { createFileRoute } from "@tanstack/react-router";
import type { SearchNav } from "@/components/command-palette";
import { docsConfig } from "@/config/docs";

type NavItem = {
  title: string;
  href?: string;
  external?: boolean;
  pro?: boolean;
  items?: NavItem[];
};

const slim = (item: NavItem): NavItem => ({
  title: item.title,
  href: item.href,
  ...(item.external ? { external: true } : {}),
  ...(item.pro ? { pro: true } : {}),
  ...(item.items?.length ? { items: item.items.map(slim) } : {}),
});

/** The search palette's index, prerendered as a static file so pages do not carry it. */
export const Route = createFileRoute("/search-nav.json")({
  server: {
    handlers: {
      GET: () => {
        const nav: SearchNav = {
          mainNav: docsConfig.mainNav.map(slim),
          sidebarNav: docsConfig.sidebarNav.map(slim),
        };
        return Response.json(nav);
      },
    },
  },
});
