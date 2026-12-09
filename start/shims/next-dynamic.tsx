import { type ComponentType, lazy, Suspense, useSyncExternalStore } from "react";

const noop = () => () => {};

type Loader<P> = () => Promise<{ default: ComponentType<P> } | ComponentType<P>>;

/** next/dynamic on React.lazy. `ssr: false` renders the loading state on the server. */
export default function dynamic<P extends object>(
  loader: Loader<P>,
  options: { ssr?: boolean; loading?: () => React.ReactNode } = {},
) {
  const Lazy = lazy(async () => {
    const mod = await loader();
    return "default" in mod
      ? (mod as { default: ComponentType<P> })
      : { default: mod as ComponentType<P> };
  });
  return function Dynamic(props: P) {
    const fallback = options.loading ? options.loading() : null;
    // False on the server and while hydrating, so both render the same fallback first.
    const mounted = useSyncExternalStore(
      noop,
      () => true,
      () => false,
    );
    if (options.ssr === false && !mounted) return fallback;
    return (
      <Suspense fallback={fallback}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}
