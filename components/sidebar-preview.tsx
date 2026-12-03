"use client";

import "./sidebar-preview.css";

import { useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { getPreviewMedia, type PreviewTheme } from "@/lib/preview-media";

const WIDTH = 240;
const HEIGHT = 192; // The recordings' 5:4 frame.
const GAP = 8;
const EDGE = 8;

type Shown = { story: string; top: number; left: number };

/**
 * The recorded loop of a sidebar component, beside the row under the pointer. It appears, moves
 * and disappears at once, with no transition, so sweeping down the list flips through previews.
 * Rows without a recording show nothing. Mouse and pen only: touch has no hover to preview with.
 */
export function SidebarPreview({ navigation }: { navigation: HTMLElement | null }) {
  const [shown, setShown] = useState<Shown | null>(null);
  const reduceMotion = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const theme: PreviewTheme = resolvedTheme === "dark" ? "dark" : "light";

  useEffect(() => {
    if (!navigation) return;
    const hide = () => setShown(null);
    const over = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const target = event.target as Element;
      const row = target.closest<HTMLElement>(".sidebar-item");
      // The gaps between rows keep the current preview, so moving down the list never blinks.
      if (!row) {
        if (target.closest("a, button, h2")) hide();
        return;
      }
      const story = row.dataset.story;
      if (!story || !getPreviewMedia(story)) return hide();
      const bounds = row.getBoundingClientRect();
      const sidebar = navigation.closest("aside")?.getBoundingClientRect();
      const top = bounds.top + bounds.height / 2 - HEIGHT / 2;
      setShown({
        story,
        top: Math.min(Math.max(top, EDGE), window.innerHeight - HEIGHT - EDGE),
        left: (sidebar?.right ?? bounds.right) + GAP,
      });
    };
    navigation.addEventListener("pointerover", over);
    navigation.addEventListener("pointerleave", hide);
    navigation.addEventListener("pointerdown", hide);
    navigation.addEventListener("scroll", hide, { passive: true });
    window.addEventListener("blur", hide);
    return () => {
      navigation.removeEventListener("pointerover", over);
      navigation.removeEventListener("pointerleave", hide);
      navigation.removeEventListener("pointerdown", hide);
      navigation.removeEventListener("scroll", hide);
      window.removeEventListener("blur", hide);
    };
  }, [navigation]);

  const media = shown && getPreviewMedia(shown.story);
  if (!shown || !media) return null;
  return createPortal(
    <div
      className="sidebar-preview"
      style={{ top: shown.top, left: shown.left, width: WIDTH, height: HEIGHT }}
      aria-hidden="true"
    >
      {media.video && !reduceMotion ? (
        <video
          key={`${shown.story}.${theme}`}
          src={media.video(theme)}
          poster={media.poster(theme)}
          autoPlay
          muted
          loop
          playsInline
        />
      ) : (
        // biome-ignore lint/performance/noImgElement: a remote still in a static export
        <img key={`${shown.story}.${theme}`} src={media.poster(theme)} alt="" />
      )}
    </div>,
    document.body,
  );
}
