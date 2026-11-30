"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitHubStarLink } from "@/components/github-star-link";
import { ModeToggle } from "@/components/mode-toggle";

export function SiteHeader() {
  const pathname = usePathname();
  if (
    pathname === "/" ||
    pathname === "/components" ||
    /^\/(components|effects|sections)(\/|$)/.test(pathname) ||
    pathname.startsWith("/docs/") ||
    pathname.startsWith("/demos") ||
    pathname === "/resources"
  )
    return null;
  return (
    <header className="flex h-(--site-header-height) items-center justify-between gap-3 border-b border-border px-4 sm:px-7">
      <Link
        href="/docs/setup"
        className="text-xs text-muted-foreground transition-colors hover:text-foreground"
      >
        Documentation
      </Link>
      <div className="flex items-center gap-2">
        <GitHubStarLink
          source="header"
          className="hidden items-center gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground sm:inline-flex"
        >
          GitHub
        </GitHubStarLink>
        <ModeToggle />
      </div>
    </header>
  );
}
