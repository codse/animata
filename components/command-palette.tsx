"use client";

import { CircleIcon, FileIcon, LaptopIcon, MoonIcon, SunIcon } from "@radix-ui/react-icons";
import { defaultFilter } from "cmdk";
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

/** One searchable page: its own title, and the sidebar section it sits under. */
type SearchEntry = {
  title: string;
  href: string;
  section: string;
  component: boolean;
  pro?: boolean;
};

/** Sidebar groups that hold docs pages; every other group is a component category. */
const DOC_GROUPS = new Set(["Getting Started", "Contributing"]);

/** Flattens the index into pages, in sidebar order, without duplicate links. */
function searchEntries(nav: SearchNav): SearchEntry[] {
  const entries = new Map<string, SearchEntry>();
  const add = (item: NavItem, section: string, component: boolean) => {
    if (item.href && !item.external && !entries.has(item.href)) {
      entries.set(item.href, {
        title: item.title,
        href: item.href,
        section,
        component,
        pro: item.pro,
      });
    }
  };
  for (const item of nav.mainNav) add(item, "Links", false);
  for (const group of nav.sidebarNav) {
    const component = !DOC_GROUPS.has(group.title);
    for (const item of group.items ?? []) {
      if (item.items?.length) {
        for (const child of item.items) add(child, item.title, component);
      } else {
        add(item, group.title, component);
      }
    }
  }
  return [...entries.values()];
}

/** Below this, a fuzzy match is noise (a few scattered letters), so it is left out. */
const MIN_SCORE = 0.01;

/**
 * Scores a page against the query. A match on the page's own title counts in full; a match
 * that needs the section name (like "changelog" for a month) counts half, so a page named
 * after the query always ranks above one that only sits in a matching section.
 */
function scoreEntry(entry: SearchEntry, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const path = `${entry.section} ${entry.title}`;
  let score = Math.max(defaultFilter(entry.title, q), defaultFilter(path, q) * 0.5);
  // Words in any order: "bubble glass" finds Glass Bubble. Same weighting as above: words
  // all in the title count in full, words that need the section name count half.
  const words = q.split(/\s+/);
  const hasAll = (text: string) => words.every((word) => text.toLowerCase().includes(word));
  if (words.length > 1) {
    if (hasAll(entry.title)) score = Math.max(score, 0.3);
    else if (hasAll(path)) score = Math.max(score, 0.15);
  }
  return score < MIN_SCORE ? 0 : score;
}

/** Best match first; on a tie, components before docs pages, then sidebar order. */
function rankEntries(entries: SearchEntry[], query: string) {
  return entries
    .map((entry, order) => ({ entry, order, score: scoreEntry(entry, query) }))
    .filter((hit) => hit.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(b.entry.component) - Number(a.entry.component) ||
        a.order - b.order,
    )
    .map((hit) => hit.entry);
}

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
  return (
    // The palette ranks results itself (see rankEntries): cmdk's own sort keeps sidebar groups in
    // place, so a weak match in an early group was listed and selected above an exact name.
    <CommandDialog open={open} onOpenChange={setOpen} commandProps={{ shouldFilter: false }}>
      {/* The dialog unmounts its content when closed, so the query starts empty on every open. */}
      <PaletteBody nav={nav} close={() => setOpen(false)} />
    </CommandDialog>
  );
}

function PaletteBody({ nav, close }: { nav?: SearchNav; close: () => void }) {
  const router = useRouter();
  const { setTheme } = useTheme();
  const [search, setSearch] = React.useState("");
  const entries = React.useMemo(() => (nav ? searchEntries(nav) : []), [nav]);
  const query = search.trim();
  const results = React.useMemo(() => (query ? rankEntries(entries, query) : []), [entries, query]);
  const runCommand = (command: () => unknown) => {
    close();
    command();
  };
  const themes = [
    { title: "Light", theme: "light", Icon: SunIcon },
    { title: "Dark", theme: "dark", Icon: MoonIcon },
    { title: "System", theme: "system", Icon: LaptopIcon },
  ];
  const themeResults = query
    ? themes.filter((item) => defaultFilter(`Theme ${item.title}`, query) >= MIN_SCORE)
    : themes;

  return (
    <>
      <CommandInput
        placeholder="Type a command or search..."
        value={search}
        onValueChange={setSearch}
      />
      {/* Fixed height: the box keeps its size while the index loads and while filtering. */}
      <CommandList className="h-[min(300px,50svh)]">
        <CommandEmpty>No results found.</CommandEmpty>
        {query ? (
          results.length ? (
            <CommandGroup heading="Results">
              {results.map((entry) => (
                <CommandItem
                  key={entry.href}
                  value={entry.href}
                  onSelect={() => {
                    runCommand(() => router.push(entry.href));
                  }}
                >
                  <div className="mr-2 flex h-4 w-4 items-center justify-center">
                    {entry.component ? (
                      <CircleIcon className="h-3 w-3" />
                    ) : (
                      <FileIcon className="h-4 w-4" />
                    )}
                  </div>
                  <span className="truncate">{entry.title}</span>
                  {entry.pro && <ProBadge className="ml-2 shrink-0" quiet />}
                  <span className="ml-auto shrink-0 pl-3 text-xs opacity-60">{entry.section}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null
        ) : (
          <BrowseList nav={nav} onNavigate={(href) => runCommand(() => router.push(href))} />
        )}
        {themeResults.length ? (
          <>
            <CommandSeparator />
            <CommandGroup heading="Theme">
              {themeResults.map(({ title, theme, Icon }) => (
                <CommandItem
                  key={theme}
                  value={`theme-${theme}`}
                  onSelect={() => runCommand(() => setTheme(theme))}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  {title}
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        ) : null}
      </CommandList>
    </>
  );
}

/** The full index in sidebar order, shown before anything is typed. */
function BrowseList({ nav, onNavigate }: { nav?: SearchNav; onNavigate: (href: string) => void }) {
  return (
    <>
      <CommandGroup heading="Links">
        {(nav?.mainNav ?? []).flatMap((navItem) =>
          navItem.external
            ? []
            : [
                <CommandItem
                  key={navItem.href}
                  value={navItem.href}
                  onSelect={() => {
                    onNavigate(navItem.href as string);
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
                  value={child.href}
                  onSelect={() => {
                    onNavigate(child.href as string);
                  }}
                >
                  <div className="mr-2 flex h-4 w-4 items-center justify-center">
                    <CircleIcon className="h-3 w-3" />
                  </div>
                  {child.title}
                  {child.pro && <ProBadge className="ml-2" quiet />}
                </CommandItem>
              ));
            }
            return [
              <CommandItem
                key={navItem.href}
                value={navItem.href}
                onSelect={() => {
                  onNavigate(navItem.href as string);
                }}
              >
                <div className="mr-2 flex h-4 w-4 items-center justify-center">
                  <CircleIcon className="h-3 w-3" />
                </div>
                {navItem.title}
                {navItem.pro && <ProBadge className="ml-2" quiet />}
              </CommandItem>,
            ];
          })}
        </CommandGroup>
      ))}
    </>
  );
}
