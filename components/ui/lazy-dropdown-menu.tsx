"use client";

import type * as Radix from "@radix-ui/react-dropdown-menu";
import {
  type ComponentProps,
  cloneElement,
  createContext,
  isValidElement,
  type KeyboardEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useFirstInteraction } from "@/hooks/use-first-interaction";
import { cn } from "@/lib/utils";

/**
 * Radix Dropdown Menu with the same parts and props, whose code loads on demand: when a pointer
 * or focus reaches a trigger, when the reader presses one, or once the page is quiet after the
 * reader engages. Until then each trigger renders as the same closed button, so nothing moves
 * when the real menu takes over, and a press made before the code arrived opens it on arrival.
 */
type RadixModule = typeof Radix;

let radix: RadixModule | undefined;
let requested = false;
const listeners = new Set<() => void>();

function load() {
  if (requested) return;
  requested = true;
  import("@radix-ui/react-dropdown-menu")
    .then((module) => {
      radix = module;
      for (const listener of listeners) listener();
    })
    .catch(() => {
      requested = false;
    });
}

function useRadix() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => radix,
    () => undefined,
  );
}

const PendingContext = createContext<((open: boolean) => void) | null>(null);
/**
 * Set above the part that is swapped when the code arrives, so the trigger keeps one id across
 * the swap, and knows whether the menu opens on arrival (then the menu takes focus, not it).
 */
const TriggerContext = createContext<{ id: string; opening: boolean } | null>(null);

export function Root({ children, ...props }: ComponentProps<typeof Radix.Root>) {
  const module = useRadix();
  const ready = useFirstInteraction();
  const id = useId();
  const [pendingOpen, setPendingOpen] = useState(false);
  const trigger = useMemo(() => ({ id, opening: pendingOpen }), [id, pendingOpen]);
  useEffect(() => {
    if (ready) load();
  }, [ready]);
  return (
    <TriggerContext.Provider value={trigger}>
      {module ? (
        <module.Root defaultOpen={pendingOpen || props.defaultOpen} {...props}>
          {children}
        </module.Root>
      ) : (
        <PendingContext.Provider value={setPendingOpen}>{children}</PendingContext.Provider>
      )}
    </TriggerContext.Provider>
  );
}

const OPEN_KEYS = new Set(["Enter", " ", "ArrowDown"]);

// The trigger that had focus when the menu code arrived. Swapping in the real trigger mounts a
// new element, so focus is put back on it.
let focusedTrigger: string | null = null;

export function Trigger({ asChild, children, ...props }: ComponentProps<typeof Radix.Trigger>) {
  const module = useRadix();
  const setPendingOpen = useContext(PendingContext);
  const trigger = useContext(TriggerContext);
  const ownId = useId();
  const id = trigger?.id ?? ownId;
  const opening = trigger?.opening ?? false;
  useEffect(() => {
    if (!module || focusedTrigger !== id) return;
    focusedTrigger = null;
    if (opening) return;
    const element = document.querySelector<HTMLElement>(`[data-menu-trigger="${CSS.escape(id)}"]`);
    if (element && document.activeElement !== element) element.focus({ preventScroll: true });
  }, [module, id, opening]);
  if (module) {
    return (
      <module.Trigger asChild={asChild} data-menu-trigger={id} {...props}>
        {children}
      </module.Trigger>
    );
  }
  const handlers = {
    "data-menu-trigger": id,
    onPointerEnter: (event: PointerEvent<HTMLButtonElement>) => {
      load();
      props.onPointerEnter?.(event);
    },
    onFocus: (event: React.FocusEvent<HTMLButtonElement>) => {
      load();
      focusedTrigger = id;
      props.onFocus?.(event);
    },
    onBlur: (event: React.FocusEvent<HTMLButtonElement>) => {
      if (focusedTrigger === id) focusedTrigger = null;
      props.onBlur?.(event);
    },
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      load();
      if (event.button === 0 && !event.ctrlKey) setPendingOpen?.(true);
      props.onPointerDown?.(event);
    },
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      load();
      if (OPEN_KEYS.has(event.key)) {
        event.preventDefault();
        setPendingOpen?.(true);
      }
      props.onKeyDown?.(event);
    },
  };
  const closed = {
    "aria-haspopup": "menu" as const,
    "aria-expanded": false,
    "data-state": "closed",
  };
  if (asChild && isValidElement(children)) {
    return cloneElement(children as ReactElement<Record<string, unknown>>, {
      ...props,
      ...closed,
      ...handlers,
    });
  }
  return (
    <button type="button" {...props} {...closed} {...handlers}>
      {children}
    </button>
  );
}

/** Renders the real part once the menu code is in; before that the menu is closed anyway. */
function part<P extends object>(pick: (module: RadixModule) => (props: P) => ReactNode) {
  return function Part(props: P) {
    const module = useRadix();
    if (!module) return null;
    const Component = pick(module);
    return <Component {...props} />;
  };
}

type Props<T> = T extends (props: infer P) => unknown
  ? P
  : T extends React.ComponentType<infer P>
    ? P
    : never;
type As<T> = (props: Props<T>) => ReactNode;

export const Portal = part<Props<typeof Radix.Portal>>((m) => m.Portal as As<typeof Radix.Portal>);
export const Content = part<ComponentProps<typeof Radix.Content>>(
  (m) => m.Content as As<typeof Radix.Content>,
);
export const Item = part<ComponentProps<typeof Radix.Item>>((m) => m.Item as As<typeof Radix.Item>);
export const Group = part<ComponentProps<typeof Radix.Group>>(
  (m) => m.Group as As<typeof Radix.Group>,
);
export const Label = part<ComponentProps<typeof Radix.Label>>(
  (m) => m.Label as As<typeof Radix.Label>,
);

// Styled parts, a drop-in for components/ui/dropdown-menu.tsx with the same look.
const contentClass = cn(
  "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
  "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-dropdown-menu-content-transform-origin)",
);
const itemClass =
  "relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0";

export const DropdownMenu = Root;
export const DropdownMenuTrigger = Trigger;

export function DropdownMenuContent({
  className,
  sideOffset = 4,
  ...props
}: ComponentProps<typeof Radix.Content>) {
  return (
    <Portal>
      <Content sideOffset={sideOffset} className={cn(contentClass, className)} {...props} />
    </Portal>
  );
}

export function DropdownMenuItem({ className, ...props }: ComponentProps<typeof Radix.Item>) {
  return <Item className={cn(itemClass, className)} {...props} />;
}
