"use client";

import type * as Radix from "@radix-ui/react-dialog";
import {
  type ComponentProps,
  cloneElement,
  createContext,
  isValidElement,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useSyncExternalStore,
} from "react";
import { useFirstInteraction, whenNetworkStill } from "@/hooks/use-first-interaction";

/**
 * Radix Dialog with the same parts and props, for a controlled dialog whose code loads on demand:
 * when a pointer, touch or focus reaches the trigger, when the dialog is asked to open, or once
 * the page is quiet after the reader engages (with `eager`, once the network is still). Until then the trigger is the same closed button,
 * and a press made before the code arrived opens the dialog on arrival.
 */
type RadixModule = typeof Radix;

let radix: RadixModule | undefined;
let requested = false;
const listeners = new Set<() => void>();

function load() {
  if (requested) return;
  requested = true;
  import("@radix-ui/react-dialog")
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

const OpenContext = createContext<((open: boolean) => void) | null>(null);

export function Root({
  children,
  eager = false,
  ...props
}: ComponentProps<typeof Radix.Root> & {
  /** Load once the page's network is still, without waiting for the reader to engage. */
  eager?: boolean;
}) {
  const module = useRadix();
  const ready = useFirstInteraction();
  useEffect(() => {
    if (ready || props.open) load();
  }, [ready, props.open]);
  // A dialog that is the main way around (the phone menu) should open at once on the first tap.
  useEffect(() => (eager ? whenNetworkStill(load) : undefined), [eager]);
  if (module) return <module.Root {...props}>{children}</module.Root>;
  return <OpenContext.Provider value={props.onOpenChange ?? null}>{children}</OpenContext.Provider>;
}

export function Trigger({ asChild, children, ...props }: ComponentProps<typeof Radix.Trigger>) {
  const module = useRadix();
  const setOpen = useContext(OpenContext);
  if (module) {
    return (
      <module.Trigger asChild={asChild} {...props}>
        {children}
      </module.Trigger>
    );
  }
  const handlers = {
    "aria-haspopup": "dialog" as const,
    "aria-expanded": false,
    "data-state": "closed",
    onPointerEnter: load,
    onTouchStart: load,
    onFocus: load,
    onClick: (event: MouseEvent<HTMLButtonElement>) => {
      props.onClick?.(event);
      if (event.defaultPrevented) return;
      load();
      setOpen?.(true);
    },
  };
  if (asChild && isValidElement(children)) {
    return cloneElement(children as ReactElement<Record<string, unknown>>, {
      ...props,
      ...handlers,
    });
  }
  return (
    <button type="button" {...props} {...handlers}>
      {children}
    </button>
  );
}

/** Renders the real part once the dialog code is in; before that the dialog is closed anyway. */
function part<P extends object>(pick: (module: RadixModule) => (props: P) => ReactNode) {
  return function Part(props: P) {
    const module = useRadix();
    if (!module) return null;
    const Component = pick(module);
    return <Component {...props} />;
  };
}

type As<P> = (props: P) => ReactNode;

export const Portal = part<ComponentProps<typeof Radix.Portal>>(
  (m) => m.Portal as As<ComponentProps<typeof Radix.Portal>>,
);
export const Overlay = part<ComponentProps<typeof Radix.Overlay>>(
  (m) => m.Overlay as As<ComponentProps<typeof Radix.Overlay>>,
);
export const Content = part<ComponentProps<typeof Radix.Content>>(
  (m) => m.Content as As<ComponentProps<typeof Radix.Content>>,
);
export const Title = part<ComponentProps<typeof Radix.Title>>(
  (m) => m.Title as As<ComponentProps<typeof Radix.Title>>,
);
export const Close = part<ComponentProps<typeof Radix.Close>>(
  (m) => m.Close as As<ComponentProps<typeof Radix.Close>>,
);
