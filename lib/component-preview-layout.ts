import type { LibraryComponent } from "@/lib/component-library";

/**
 * How a component sits in a gallery tile. Tiles share one surface and inner margin; these
 * fields are per-component overrides, not defaults.
 */
export type PreviewFraming = {
  /** The component's native canvas, scaled down to fit the tile. */
  size: [number, number];
  offsetY?: number;
  /** Replaces the shared tile surface, for components that need their own backdrop. */
  surface?: string;
  /** Fills the tile with no inner margin, for self-contained cards. */
  edgeToEdge?: boolean;
  /**
   * Scales the measured content to cover the whole tile body, cropping what overflows. For
   * surfaces such as backgrounds, so each fills the same window.
   */
  fill?: boolean;
  /** Upper bound on scale; defaults to 1 so small components keep their real size. */
  maxScale?: number;
};

// Canvas dimensions frame the canonical stories without replacing their content.
const framing: Record<string, PreviewFraming> = {
  "/docs/scroll/aperture-reveal": { size: [800, 640], edgeToEdge: true },
  // The scroller is taller than the tile; a canvas with room around it keeps it off the edges.
  "/docs/scroll/stacked-sections": { size: [800, 640], edgeToEdge: true },
  // As wide as the copy needs to sit inside its 384px box with even padding above and below.
  "/docs/scroll/scroll-reveal": { size: [640, 384] },
  "/docs/list/avatar-list": { size: [384, 176] },
  "/docs/list/flipping-cards": { size: [648, 536] },
  "/docs/list/menu-animation": { size: [440, 440] },
  "/docs/list/orbiting-items": { size: [480, 384], edgeToEdge: true },
  "/docs/list/orbiting-items-3-d": { size: [640, 512], edgeToEdge: true },
  "/docs/list/reveal-image": { size: [448, 480] },
  "/docs/list/transaction-list": { size: [348, 400] },
  "/docs/text/bold-copy": { size: [220, 150] },
  "/docs/background/boids-ecosystem": { size: [540, 384] },
  // A card with a gradient fill, not a page surface: covering the tile would blow up its text.
  "/docs/background/moving-gradient": { size: [480, 360], fill: false },
  "/docs/card/card-stack": { size: [350, 496] },
  "/docs/card/case-study-card": { size: [320, 424] },
  "/docs/image/tilted-cover": { size: [224, 280] },
  // The trail's photos are 176 by 224; at full size two of them fill a tile. Edge to edge, the
  // trail runs across the whole tile instead of a smaller box inside it.
  "/docs/cursor/trailing-image": { size: [600, 480], edgeToEdge: true },
  "/docs/widget/calorie-counter": { size: [512, 330] },
  "/docs/widget/reminder-widget": { size: [512, 330] },
  "/docs/hero/shape-shifter": { size: [400, 400] },
  "/docs/features/product-features": { size: [800, 700] },
  "/docs/bento-grid/eight": { size: [840, 720] },
  "/docs/bento-grid/gradient": { size: [800, 440] },
  "/docs/bento-grid/three": { size: [480, 320] },
  "/docs/loading/wide-card": { size: [480, 160] },
  "/docs/navigation/shift-tabs": { size: [440, 220] },
  "/docs/navigation/gooey-tabs": { size: [340, 200] },
  "/docs/motion/animated-border-trail": { size: [400, 220] },
  "/docs/motion/announcement-ribbon": { size: [500, 180] },
  "/docs/cursor/cursor-tracker": { size: [300, 330] },
  "/docs/motion/marquee": { size: [480, 384], edgeToEdge: true },
  // Edge to edge: the example's own backdrop covers the tile and its content keeps its size.
  // Each canvas is 5:4 like the tile.
  "/docs/navigation/sibling-focus-nav": { size: [480, 384], edgeToEdge: true },
  "/docs/text/glitch-text": { size: [560, 448], edgeToEdge: true },
  "/docs/text/light-burst": { size: [640, 512], edgeToEdge: true },
  "/docs/loading/split-reveal": { size: [480, 384], edgeToEdge: true },
  "/docs/loading/vertical-tiles": { size: [560, 448], edgeToEdge: true },
  "/docs/image/vhs-tape": { size: [560, 448], edgeToEdge: true },
  "/docs/hero/hero-section-text-hover": { size: [440, 352], edgeToEdge: true },
  // Room around the button for the hover stars.
  "/docs/button/ai-button": { size: [360, 288] },
  // Whole screens with their own margins: each canvas is as wide as its columns need.
  "/docs/scheduling/booking-app": { size: [960, 768], edgeToEdge: true },
  "/docs/scheduling/calendar": { size: [800, 640], edgeToEdge: true },
  "/docs/scheduling/booking": { size: [560, 448], edgeToEdge: true },
  "/docs/scheduling/booking-page": { size: [640, 512], edgeToEdge: true },
  "/docs/scheduling/visit-panel": { size: [560, 448], edgeToEdge: true },
  "/docs/scheduling/checkout": { size: [560, 448], edgeToEdge: true },
  "/docs/scheduling/waiting-list": { size: [560, 448], edgeToEdge: true },
  "/docs/scheduling/team-schedule": { size: [800, 640], edgeToEdge: true },
  "/docs/scheduling/service-list": { size: [640, 512], edgeToEdge: true },
  "/docs/scheduling/customer-list": { size: [640, 512], edgeToEdge: true },
  "/docs/scheduling/schedule-report": { size: [640, 512], edgeToEdge: true },
  "/docs/scheduling/schedule-settings": { size: [560, 448], edgeToEdge: true },
};
const categorySizes: Record<string, [number, number]> = {
  button: [300, 180],
  tabs: [380, 220],
  text: [480, 320],
  card: [420, 520],
  image: [400, 460],
  widget: [290, 330],
  hero: [800, 520],
  background: [480, 360],
  list: [420, 500],
  graphs: [440, 360],
};

// Slow needs CSS or Web Animations playback; Reduce motion needs a reduced state to show.
const stageSupport: Record<string, { slow: boolean; reduceMotion: boolean }> = {
  "/docs/card/card-stack": { slow: false, reduceMotion: true },
  "/docs/scroll/aperture-reveal": { slow: true, reduceMotion: true },
  "/docs/text/kinetic-center-build": { slow: true, reduceMotion: false },
};

export function getStageSupport(item: LibraryComponent) {
  return stageSupport[item.href] ?? { slow: false, reduceMotion: false };
}

/**
 * Categories whose components are whole surfaces; their tiles fill edge to edge. Heroes and
 * bento grids are layouts, and cropping them cuts off their content, so they fit whole instead.
 */
const surfaceCategories = new Set(["background"]);

export function getPreviewFraming(item: LibraryComponent): PreviewFraming {
  const base = framing[item.href] ?? { size: categorySizes[item.category] ?? [440, 380] };
  const surface = surfaceCategories.has(item.category) && !base.edgeToEdge;
  return surface && base.fill === undefined ? { ...base, fill: true } : base;
}

export function getPreviewSize(item: LibraryComponent): [number, number] {
  return getPreviewFraming(item).size;
}
