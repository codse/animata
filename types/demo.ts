import type { JSXElementConstructor, ReactNode } from "react";

/**
 * Types for component demo files (`animata/<category>/<name>.stories.tsx`).
 *
 * A demo file default-exports a `Meta` (the component and its default args) and names each
 * demo as a `StoryObj`. The docs page renders the named export, and the Props panel edits its
 * args using `argTypes`.
 */

type PropsOf<T> = T extends JSXElementConstructor<infer P> ? P : Record<string, unknown>;

type ArgsOf<T> =
  T extends JSXElementConstructor<infer P>
    ? P
    : T extends { component?: infer C }
      ? [NonNullable<C>] extends [JSXElementConstructor<infer P>]
        ? P
        : Record<string, unknown>
      : Record<string, unknown>;

export type ArgControl =
  | false
  | string
  | {
      type?: string;
      min?: number;
      max?: number;
      step?: number;
      [key: string]: unknown;
    };

/** How the Props panel shows one arg. */
export type ArgType = {
  name?: string;
  description?: string;
  control?: ArgControl;
  options?: readonly unknown[];
  table?: { disable?: boolean; [key: string]: unknown };
  [key: string]: unknown;
};

export type Meta<TComponent = unknown, TArgs = PropsOf<TComponent>> = {
  title?: string;
  component?: TComponent;
  args?: Partial<TArgs>;
  argTypes?: Record<string, ArgType>;
};

export type StoryObj<TMetaOrComponent = Meta> = {
  name?: string;
  args?: Partial<ArgsOf<TMetaOrComponent>>;
  argTypes?: Record<string, ArgType>;
  render?: (args: ArgsOf<TMetaOrComponent>) => ReactNode;
};

export type StoryFn<TArgs = Record<string, unknown>> = ((args: TArgs) => ReactNode) & {
  args?: Partial<TArgs>;
  argTypes?: Record<string, ArgType>;
};
