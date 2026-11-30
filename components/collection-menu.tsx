"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LibraryBrowseLink as Link } from "@/components/library-transitions";
import type { LibraryCollection } from "@/lib/component-taxonomy";

/**
 * Which collection the gallery shows, one click to change: the phone bar's picker and, with the
 * sidebar collapsed, the gallery title. A sort other than the default carries over.
 */
export function CollectionMenu({
  collections,
  current,
  label,
  sort,
  className,
}: {
  collections: LibraryCollection[];
  current: string;
  label: string;
  sort: string;
  className: string;
}) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [container, setContainer] = useState<HTMLElement | null>(null);
  // The menu renders inside the shell, where the color tokens live, not at the end of the body.
  useEffect(
    () => setContainer(trigger.current?.closest<HTMLElement>(".library-shell") ?? null),
    [],
  );
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger ref={trigger} className={className} aria-label={`Collection: ${label}`}>
        {label}
        <ChevronDown size={14} aria-hidden="true" />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal container={container}>
        <DropdownMenu.Content className="copy-menu collection-menu" align="start" sideOffset={4}>
          {collections.map((collection) => (
            <DropdownMenu.Item key={collection.slug} asChild className="copy-menu-item">
              <Link
                href={sort === "featured" ? collection.href : `${collection.href}?sort=${sort}`}
                scroll={false}
                aria-current={collection.slug === current ? "page" : undefined}
              >
                {collection.title}
                <span className="copy-menu-trail">{collection.count}</span>
                {collection.slug === current ? (
                  <Check size={14} aria-hidden="true" />
                ) : (
                  <span className="copy-menu-icon" />
                )}
              </Link>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
