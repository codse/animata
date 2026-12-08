"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LibraryBrowseLink as Link } from "@/components/library-transitions";
import * as DropdownMenu from "@/components/ui/lazy-dropdown-menu";
import type { LibraryCollection } from "@/lib/component-taxonomy";

/**
 * Which collection the gallery shows, one click to change: the group step of the top bar's
 * breadcrumb. A sort other than the default carries over.
 */
export function CollectionMenu({
  collections,
  current,
  label,
  count,
  sort,
  className,
}: {
  collections: LibraryCollection[];
  current: string;
  label: string;
  /** Shown as a token after the label, like the trail's other counts. */
  count?: number;
  sort: string;
  className: string;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  // Radix moves focus with the pointer, so the menu draws a focus ring only while keys drive it.
  const [input, setInput] = useState<"pointer" | "keyboard">("pointer");
  // The menu renders inside the shell, where the color tokens live, not at the end of the body.
  useEffect(
    () => setContainer(trigger.current?.closest<HTMLElement>(".library-shell") ?? null),
    [],
  );
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger
        ref={trigger}
        className={className}
        aria-label={`Collection: ${label}`}
        onPointerDown={() => setInput("pointer")}
        onKeyDown={() => setInput("keyboard")}
      >
        {label}
        {count !== undefined && <span className="collection-count">{count}</span>}
        <ChevronDown size={14} aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={container}>
        <DropdownMenu.Content
          className="collection-menu"
          data-input={input}
          align="start"
          sideOffset={6}
          onKeyDown={() => setInput("keyboard")}
          onPointerMove={() => setInput("pointer")}
        >
          {collections.map((collection) => (
            <DropdownMenu.Item key={collection.slug} asChild className="collection-menu-item">
              <Link
                href={sort === "featured" ? collection.href : `${collection.href}?sort=${sort}`}
                scroll={false}
                aria-current={collection.slug === current ? "page" : undefined}
              >
                {collection.title}
                <span className="collection-menu-count">{collection.count}</span>
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
