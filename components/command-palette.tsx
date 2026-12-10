"use client";

import { CircleIcon, FileIcon, LaptopIcon, MoonIcon, SunIcon } from "@radix-ui/react-icons";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import * as React from "react";
import { ProBadge } from "@/components/pro-badge";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

type NavItem = {
  title: string;
  href?: string;
  external?: boolean;
  pro?: boolean;
  items?: NavItem[];
};
export type SearchNav = { mainNav: NavItem[]; sidebarNav: NavItem[] };

let index: Promise<SearchNav> | undefined;

/** Fetches the search index once; the menu calls it on hover so it is ready when opened. */
export function loadSearchNav() {
  index ??= fetch("/search-nav.json")
    .then((response) => {
      if (!response.ok) throw new Error(`search-nav.json: ${response.status}`);
      return response.json() as Promise<SearchNav>;
    })
    .catch((error: unknown) => {
      // A failed load is not cached, so the next open tries again.
      index = undefined;
      throw error;
    });
  return index;
}

export default function CommandPalette({
  open,
  setOpen,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
}) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [nav, setNav] = React.useState<SearchNav>();
  // Loads on open, so a failed earlier load is retried; a loaded index comes from the cache.
  React.useEffect(() => {
    if (!open) return;
    let live = true;
    loadSearchNav()
      .then((loaded) => live && setNav(loaded))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [open]);
  const runCommand = (command: () => unknown) => {
    setOpen(false);
    command();
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Type a command or search..." />
      {/* Fixed height: the box keeps its size while the index loads and while filtering. */}
      <CommandList className="h-[min(300px,50svh)]">
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Links">
          {(nav?.mainNav ?? []).flatMap((navItem) =>
            navItem.external
              ? []
              : [
                  <CommandItem
                    key={navItem.href}
                    value={navItem.title}
                    onSelect={() => {
                      runCommand(() => router.push(navItem.href as string));
                    }}
                  >
                    <FileIcon className="mr-2 h-4 w-4" />
                    {navItem.title}
                  </CommandItem>,
                ],
          )}
        </CommandGroup>
        {(nav?.sidebarNav ?? []).map((group) => (
          <CommandGroup key={group.title} heading={group.title}>
            {group.items?.flatMap((navItem) => {
              if (navItem.items?.length) {
                return navItem.items.map((child) => (
                  <CommandItem
                    key={child.href}
                    value={`${navItem.title} ${child.title}${child.pro ? " pro" : ""}`}
                    onSelect={() => {
                      runCommand(() => router.push(child.href as string));
                    }}
                  >
                    <div className="mr-2 flex h-4 w-4 items-center justify-center">
                      <CircleIcon className="h-3 w-3" />
                    </div>
                    {child.title}
                    {child.pro && <ProBadge className="ml-2" />}
                  </CommandItem>
                ));
              }
              return [
                <CommandItem
                  key={navItem.href}
                  value={`${navItem.title}${navItem.pro ? " pro" : ""}`}
                  onSelect={() => {
                    runCommand(() => router.push(navItem.href as string));
                  }}
                >
                  <div className="mr-2 flex h-4 w-4 items-center justify-center">
                    <CircleIcon className="h-3 w-3" />
                  </div>
                  {navItem.title}
                  {navItem.pro && <ProBadge className="ml-2" />}
                </CommandItem>,
              ];
            })}
          </CommandGroup>
        ))}
        <CommandSeparator />
        <CommandGroup heading="Theme">
          <CommandItem onSelect={() => runCommand(() => setTheme("light"))}>
            <SunIcon className="mr-2 h-4 w-4" />
            Light
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setTheme("dark"))}>
            <MoonIcon className="mr-2 h-4 w-4" />
            Dark
          </CommandItem>
          <CommandItem onSelect={() => runCommand(() => setTheme("system"))}>
            <LaptopIcon className="mr-2 h-4 w-4" />
            System
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
