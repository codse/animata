import type { AccentPalette } from "@/lib/accent";

/**
 * Components that take the picked accent through their props, keyed by story path. Each entry names
 * the props that carry the accent and which tone of it they get. Components that read the --accent
 * token need no entry. Props that take Tailwind classes or nested objects are left out.
 */
export const accentArgs: Record<string, (accent: AccentPalette) => Record<string, string>> = {
  "background/diagonal-lines": (a) => ({ color: a.light }),
  "background/dot": (a) => ({ color: a.light }),
  "background/grid": (a) => ({ color: a.light }),
  "background/zigzag": (a) => ({ color: a.light }),
  "button/arrow-button": (a) => ({ buttonOverlayColor: a.base, borderColor: a.light }),
  "button/slide-arrow-button": (a) => ({ primaryColor: a.base }),
  "card/glowing-card": (a) => ({ fromColor: a.dark, viaColor: a.base, toColor: a.light }),
  "container/animated-border-trail": (a) => ({ trailColor: a.base }),
  "icon/icon-ripple": (a) => ({ iconColor: a.base, borderColor: a.light }),
  "widget/team-clock": (a) => ({ accentColor: a.base }),
};
