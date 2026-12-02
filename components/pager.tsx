import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { docsConfig } from "@/config/docs";
import { cn } from "@/lib/utils";
import type { NavItem, NavItemWithChildren } from "@/types";

interface DocsPagerProps {
  doc: { slug: string };
  /** The list to page through; the docs sidebar unless a page passes its own, like the blog. */
  nav?: NavItemWithChildren[];
}

export function DocsPager({ doc, nav = docsConfig.sidebarNav }: DocsPagerProps) {
  const pager = getPagerForDoc(doc, nav);

  if (!pager) {
    return null;
  }

  return (
    <div className="grid grid-cols-[minmax(0,auto)_minmax(0,auto)] items-center justify-between gap-4">
      {pager?.prev?.href && (
        <Link
          href={pager.prev.href}
          className={cn(buttonVariants({ variant: "outline" }), "group/roll col-start-1 min-w-0")}
        >
          <ChevronLeftIcon className="mr-2 h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover/roll:-translate-x-0.5 motion-reduce:transition-none" />
          <span className="min-w-0 truncate">{pager.prev.title}</span>
        </Link>
      )}
      {pager?.next?.href && (
        <Link
          href={pager.next.href}
          className={cn(buttonVariants({ variant: "outline" }), "group/roll col-start-2 min-w-0")}
        >
          <span className="min-w-0 truncate">{pager.next.title}</span>
          <ChevronRightIcon className="ml-2 h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover/roll:translate-x-0.5 motion-reduce:transition-none" />
        </Link>
      )}
    </div>
  );
}

function getPagerForDoc(doc: { slug: string }, nav: NavItemWithChildren[]) {
  const flattenedLinks = [null, ...flatten(nav), null];
  const activeIndex = flattenedLinks.findIndex((link) => doc.slug === link?.href);
  const prev = activeIndex !== 0 ? flattenedLinks[activeIndex - 1] : null;
  const next = activeIndex !== flattenedLinks.length - 1 ? flattenedLinks[activeIndex + 1] : null;
  return {
    prev,
    next,
  };
}

function flatten(links: NavItemWithChildren[]): NavItem[] {
  return links
    .reduce<NavItem[]>((flat, link) => {
      return flat.concat(link.items?.length ? flatten(link.items) : link);
    }, [])
    .filter((link) => !link?.disabled);
}
