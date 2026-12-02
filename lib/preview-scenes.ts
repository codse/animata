/**
 * Ways the component page stage can show a component besides on its own. Each category offers
 * the contexts its components are used in; a doc can replace the list with `previews` in its
 * frontmatter, and an empty list shows no control.
 */
export const PREVIEW_SCENES = [
  // The component on its own. Each category names it in its own terms.
  "canvas",
  "display",
  "solo",
  "single",
  // Contexts.
  "hero",
  "tile",
  "mobile",
  "article",
  "photo",
  "card",
  "form",
  "grid",
] as const;
export type PreviewScene = (typeof PREVIEW_SCENES)[number];

const categoryScenes: Record<string, PreviewScene[]> = {
  background: ["canvas", "hero", "tile", "mobile"],
  text: ["display", "article", "photo"],
  button: ["solo", "card", "form"],
  loading: ["solo", "card"],
  card: ["single", "grid"],
};

const known = new Set<string>(PREVIEW_SCENES);

/** The scenes a component's stage offers: its doc's list when it has one, else its category's. */
export function getPreviewScenes(category: string, override?: string[]): PreviewScene[] {
  const scenes = (override ?? categoryScenes[category] ?? []).filter(
    (scene): scene is PreviewScene => known.has(scene),
  );
  // One choice is no choice.
  return scenes.length > 1 ? scenes : [];
}
