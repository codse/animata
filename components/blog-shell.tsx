"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { blogPosts } from "@/config/blog";
import { cn } from "@/lib/utils";

const formatDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });

/** The blog's page frame: posts on the breadcrumb's left edge, the article beside them. */
export function BlogShell({ children }: { children: ReactNode }) {
  const pathname = usePathname().replace(/(.)\/$/, "$1");

  return (
    <div className="items-start gap-10 px-(--page-inset) pt-4 pb-8 @3xl/page:grid @3xl/page:grid-cols-[200px_minmax(0,1fr)]">
      {/* The rows' shade reaches 8px outside the column, so their text stays on its edge. */}
      <nav
        aria-label="Recent posts"
        className="sticky top-16 -mx-2 hidden max-h-[calc(100svh-5rem)] overflow-y-auto text-sm @3xl/page:block"
        data-blog-nav
      >
        <p className="px-2 pb-2 font-medium">Recent posts</p>
        <ul className="grid gap-0.5">
          {blogPosts.map((post) => {
            const current = pathname === post.href;
            return (
              <li key={post.href}>
                <Link
                  href={post.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "block rounded-md px-2 py-1.5 outline-offset-[-2px] transition-colors hover:bg-muted",
                    current && "bg-muted",
                  )}
                >
                  <span className="line-clamp-3 text-pretty">{post.title}</span>
                  <time
                    dateTime={post.date.toISOString().slice(0, 10)}
                    className="mt-0.5 block text-xs text-muted-foreground"
                  >
                    {formatDate.format(post.date)}
                  </time>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {children}
    </div>
  );
}
