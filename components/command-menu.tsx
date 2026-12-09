"use client";

import dynamic from "next/dynamic";
import type { ComponentPropsWithoutRef } from "react";
import * as React from "react";
import { Button } from "@/components/ui/button";
import { useFirstInteraction } from "@/hooks/use-first-interaction";
import { cn } from "@/lib/utils";

const loadPalette = () => import("@/components/command-palette");
const CommandPalette = dynamic(loadPalette, { ssr: false });

/** Warm the palette code and its index before the first open. */
function warm() {
  void loadPalette().then((module) => module.loadSearchNav());
}

export function CommandMenu(props: ComponentPropsWithoutRef<typeof Button>) {
  const [open, setOpen] = React.useState(false);
  const [mounted, setMounted] = React.useState(false);

  // Load the palette once the reader engages and the page is idle, so even the first Cmd+K
  // opens at full size without weighing on the first load.
  const interacted = useFirstInteraction();
  React.useEffect(() => {
    if (!interacted) return;
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(warm, { timeout: 3000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(warm, 1500);
    return () => window.clearTimeout(id);
  }, [interacted]);

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || e.key === "/") {
        if (
          (e.target instanceof HTMLElement && e.target.isContentEditable) ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLSelectElement
        ) {
          return;
        }

        e.preventDefault();
        setMounted(true);
        setOpen((open) => !open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  return (
    <>
      <Button
        variant="outline"
        className={cn(
          // A field, not a button: it does not shrink when pressed.
          "relative h-8 max-h-8 justify-start gap-2 rounded-lg border border-border bg-[hsl(var(--surface-alt))] px-3 text-sm font-normal text-muted-foreground shadow-none transition-colors hover:bg-[hsl(var(--surface-alt))] hover:text-foreground sm:w-48 sm:px-4 [&:active:not(:focus-visible)]:scale-100",
        )}
        aria-label="Search components ⌘K"
        aria-keyshortcuts="Meta+K Control+K"
        onPointerEnter={warm}
        onFocus={warm}
        onClick={() => {
          setMounted(true);
          setOpen(true);
        }}
        {...props}
      >
        <span className="inline-flex flex-1">Search components</span>
        <kbd aria-hidden className="pointer-events-none hidden shrink-0 select-none sm:flex">
          <span>⌘</span>
          <span>K</span>
        </kbd>
      </Button>
      {mounted ? <CommandPalette open={open} setOpen={setOpen} /> : null}
    </>
  );
}
