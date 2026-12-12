/**
 * Recorded previews and share cards of Animata Pro components. Their entries live in the Pro repo
 * (web/lib/pro/*.json); scripts/pro.mjs mounts them here when the build has Pro, and without Pro
 * these are empty.
 */
// import.meta.glob exists only under Vite (the site build, which sets import.meta.env.MODE); other
// bundlers get no Pro entries.
const mounted: Record<string, { default: unknown }> = import.meta.env?.MODE
  ? import.meta.glob<{ default: unknown }>("./pro/{preview-media,og-manifest}.json", {
      eager: true,
    })
  : {};

export function proManifest<T>(name: "preview-media" | "og-manifest"): Record<string, T> {
  return (mounted[`./pro/${name}.json`]?.default ?? {}) as Record<string, T>;
}
