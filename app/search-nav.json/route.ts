import type { SearchNav } from "@/components/command-palette";
import { docsConfig } from "@/config/docs";

export const dynamic = "force-static";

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

/** The search palette's index, served as a static file so pages do not carry it. */
export function GET() {
  const nav: SearchNav = {
    mainNav: docsConfig.mainNav.map(slim),
    sidebarNav: docsConfig.sidebarNav.map(slim),
  };
  return Response.json(nav);
}
