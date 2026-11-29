/**
 * The demo that /demo and the docs navigation open first. Kept apart from `demos.ts`, whose demo
 * components must not load on pages that only need this link.
 */
export const DEFAULT_DEMO = { group: "hero", item: "launch-shift" } as const;

export const DEFAULT_DEMO_HREF = `/demo/${DEFAULT_DEMO.group}/${DEFAULT_DEMO.item}` as const;
