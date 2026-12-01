import manifest from "./preview-media.json";

/**
 * Recorded gallery previews, written by `pnpm previews:build`. Each entry holds the content hash
 * of the recording and whether the component moves on its own. Components that move only on
 * hover or click get a still; the rest get a short loop. Both come in light and dark.
 */
export type PreviewMediaEntry = { hash: string; video: boolean };

export type PreviewTheme = "light" | "dark";

// Override to try recordings from ./.preview-out before they are uploaded.
const PUBLIC_BASE =
  process.env.NEXT_PUBLIC_PREVIEW_MEDIA_BASE?.replace(/\/$/, "") || "https://assets.animata.design";

const entries = manifest as unknown as Record<string, PreviewMediaEntry>;

export function getPreviewMedia(story: string) {
  const entry = entries[story];
  if (!entry) return null;
  const url = (theme: PreviewTheme, ext: string) =>
    `${PUBLIC_BASE}/${previewMediaKey(story, theme, entry.hash, ext)}`;
  return {
    poster: (theme: PreviewTheme) => url(theme, "webp"),
    video: entry.video ? (theme: PreviewTheme) => url(theme, "mp4") : null,
  };
}

/** The R2 key for one recorded file. Shared with the recording script. */
export function previewMediaKey(story: string, theme: PreviewTheme, hash: string, ext: string) {
  return `previews/${story}.${theme}.${hash}.${ext}`;
}
