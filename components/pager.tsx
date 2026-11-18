import { ChevronLeftIcon, ChevronRightIcon } from "@radix-ui/react-icons";
import Link from "next/link";
import { ButtonLabel, buttonVariants } from "@/components/ui/button";
import { docsConfig } from "@/config/docs";
import { cn } from "@/lib/utils";
import type { NavItem, NavItemWithChildren } from "@/types";

interface DocsPagerProps {
  doc: { slug: string };
}

export function DocsPager({ doc }: DocsPagerProps) {
  const pager = getPagerForDoc(doc);

  if (!pager) {
    return null;
  }

  return (
    <div className="flex flex-row items-center justify-between">
      {pager?.prev?.href && (
        <Link
          href={pager.prev.href}
          className={cn(buttonVariants({ variant: "outline" }), "group/roll")}
        >
          <ChevronLeftIcon className="mr-2 h-4 w-4 transition-transform duration-150 ease-out group-hover/roll:-translate-x-0.5 motion-reduce:transition-none" />
          <ButtonLabel text={pager.prev.title} />
        </Link>
      )}
      {pager?.next?.href && (
        <Link
          href={pager.next.href}
          className={cn(buttonVariants({ variant: "outline" }), "group/roll ml-auto")}
        >
          <ButtonLabel text={pager.next.title} />
          <ChevronRightIcon className="ml-2 h-4 w-4 transition-transform duration-150 ease-out group-hover/roll:translate-x-0.5 motion-reduce:transition-none" />
        </Link>
      )}
    </div>
  );
}

function getPagerForDoc(doc: { slug: string }) {
  const flattenedLinks = [null, ...flatten(docsConfig.sidebarNav), null];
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
