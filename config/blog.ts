import { blogs as allBlogs } from "#site/content";

import type { SidebarNavItem } from "@/types";

export interface BlogPostLink extends SidebarNavItem {
  href: string;
  date: Date;
}

/** Published posts, newest first. The blog's post list and its pager both follow this order. */
export const blogPosts: BlogPostLink[] = allBlogs
  .filter((doc) => doc.published)
  .map((doc) => ({
    title: doc.title,
    href: doc.slug,
    items: [],
    date: new Date(doc.date ?? 0),
  }))
  .sort((a, b) => b.date.getTime() - a.date.getTime());

export const blogSidebarNav = [{ title: "Recent posts", href: "/blog", items: blogPosts }];
