import {
  notFound as tanstackNotFound,
  useLocation,
  useRouter as useTanstackRouter,
} from "@tanstack/react-router";
import { useMemo } from "react";

/** next/navigation on the TanStack router. */
export function usePathname() {
  return useLocation({ select: (location) => location.pathname });
}

export function useSearchParams() {
  const search = useLocation({ select: (location) => location.searchStr });
  return useMemo(() => new URLSearchParams(search), [search]);
}

export function useRouter() {
  const router = useTanstackRouter();
  return useMemo(
    () => ({
      push: (href: string, options?: { scroll?: boolean }) =>
        router.navigate({ href, resetScroll: options?.scroll !== false } as never),
      replace: (href: string, options?: { scroll?: boolean }) =>
        router.navigate({ href, replace: true, resetScroll: options?.scroll !== false } as never),
      prefetch: (href: string) => {
        router.preloadRoute({ href } as never).catch(() => {});
      },
      back: () => router.history.back(),
      forward: () => router.history.forward(),
      refresh: () => router.invalidate(),
    }),
    [router],
  );
}

export function useParams() {
  return {};
}

export function notFound(): never {
  throw tanstackNotFound();
}

export function redirect(href: string): never {
  throw new Error(`redirect(${href}) is not supported in the TanStack build`);
}
