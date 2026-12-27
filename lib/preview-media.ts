import manifest from "./preview-media.json";
import { proManifest } from "./pro-media";

/**
 * Recorded gallery previews, written by `pnpm previews:build`. Each entry holds the content hash
 * of the recording and whether the component moves on its own. Components that move only on
 * hover or click get a still; the rest get a short loop. Both come in light and dark.
 */
export type PreviewMediaEntry = { hash: string; video: boolean; source?: string };

export type PreviewTheme = "light" | "dark";

// Override to try recordings from ./.preview-out before they are uploaded.
const PUBLIC_BASE =
  process.env.NEXT_PUBLIC_PREVIEW_MEDIA_BASE?.replace(/\/$/, "") || "https://assets.animata.design";

const entries: Record<string, PreviewMediaEntry> = {
  ...(manifest as unknown as Record<string, PreviewMediaEntry>),
  ...proManifest<PreviewMediaEntry>("preview-media"),
};

// Components that changed since their take was filmed (set at build time by next.config.mjs).
// They show live, so the gallery never shows an out-of-date loop.
const stale = new Set(process.env.NEXT_PUBLIC_PREVIEW_STALE?.split(",").filter(Boolean));

// Composed screenshots, kept with the code: `<story>.<theme>.webp`. A component that is a whole
// screen reads better as one framed picture than as a loop of the screen at tile size. Only Vite
// has import.meta.glob (see pro-media.ts); under Next these components show live.
const stills: Record<string, string> = import.meta.env?.MODE
  ? import.meta.glob<string>("../components/gallery-stills/*.webp", {
      eager: true,
      query: "?url",
      import: "default",
    })
  : {};
const stillOf = (story: string, theme: PreviewTheme) =>
  stills[`../components/gallery-stills/${story}.${theme}.webp`];

export function getPreviewMedia(story: string) {
  if (stillOf(story, "light") && stillOf(story, "dark"))
    return { poster: (theme: PreviewTheme) => stillOf(story, theme), video: null };
  const entry = entries[story];
  if (!entry || stale.has(story)) return null;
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
