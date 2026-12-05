/**
 * Ways the component page stage can show a component besides on its own. Scenes are opt-in: a doc
 * lists the ones it offers with `previews` in its frontmatter, designed around that demo's use.
 * A category can also set a default list below; none does today.
 */
export const PREVIEW_SCENES = [
  // The component on its own. Each category names it in its own terms.
  "canvas",
  "solo",
  "single",
  // Contexts.
  "hero",
  "tile",
  "mobile",
  "card",
  "form",
  "grid",
] as const;
export type PreviewScene = (typeof PREVIEW_SCENES)[number];

// Category defaults, for example `button: ["solo", "card", "form"]`. Empty: no scene shows unless
// a doc asks for it.
const categoryScenes: Record<string, PreviewScene[]> = {};

const known = new Set<string>(PREVIEW_SCENES);

/** The scenes a component's stage offers: its doc's list when it has one, else its category's. */
export function getPreviewScenes(category: string, override?: string[]): PreviewScene[] {
  const scenes = (override ?? categoryScenes[category] ?? []).filter(
    (scene): scene is PreviewScene => known.has(scene),
  );
  // One choice is no choice.
  return scenes.length > 1 ? scenes : [];
}
