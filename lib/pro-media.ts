/**
 * Recorded previews and share cards of Animata Pro components. Their entries live in the Pro repo
 * (web/lib/pro/*.json); scripts/pro.mjs mounts them here when the build has Pro, and without Pro
 * these are empty.
 */
const mounted = import.meta.glob<{ default: unknown }>("./pro/{preview-media,og-manifest}.json", {
  eager: true,
});

export function proManifest<T>(name: "preview-media" | "og-manifest"): Record<string, T> {
  return (mounted[`./pro/${name}.json`]?.default ?? {}) as Record<string, T>;
}
