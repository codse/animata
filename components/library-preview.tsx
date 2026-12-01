"use client";

import { useInView, useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { Component, memo, type ReactNode, useEffect, useRef, useState } from "react";
import { preloadStory, StoryRenderer } from "@/components/component-preview";
import type { LibraryComponent } from "@/lib/component-library";
import { getPreviewFraming, type PreviewFraming } from "@/lib/component-preview-layout";
import { getPreviewMedia, type PreviewTheme } from "@/lib/preview-media";
import { distanceToViewport, enqueuePreviewTask } from "@/lib/preview-scheduler";

const PREVIEW_FILL = 0.84;
const FOCUSABLE =
  "a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]";

type Box = { x: number; y: number; width: number; height: number };

const PAINTED_TAGS = new Set(["svg", "img", "canvas", "video", "input", "button", "textarea"]);

/** Whether an element draws something of its own, rather than only laying out its children. */
function paints(element: Element) {
  if (PAINTED_TAGS.has(element.localName)) return true;
  const style = getComputedStyle(element);
  return (
    !/rgba\([^)]*,\s*0\)|transparent/.test(style.backgroundColor) ||
    style.backgroundImage !== "none" ||
    style.boxShadow !== "none" ||
    Number.parseFloat(style.borderTopWidth) + Number.parseFloat(style.borderLeftWidth) > 0
  );
}

/**
 * The box a story actually draws in, in canvas pixels. Canvas sizes are a guess at a story's
 * footprint; measuring the painted content lets every tile frame its component the same way.
 */
function measureContent(canvas: HTMLElement): Box | null {
  const base = canvas.getBoundingClientRect();
  const scale = base.width / canvas.offsetWidth;
  if (!scale) return null;
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  // Content past the canvas's sides still counts, so a story wider than its canvas guess is
  // scaled to fit. Above and below, the canvas still clips: there a story's extra height is
  // scroll length or an exit sliding away. What a story hides itself, such as a marquee track
  // or a ticker's window, is cut away by clipping to each ancestor that hides its overflow.
  const clips = new Map<Element, DOMRect | null>();
  const clipOf = (element: Element) => {
    if (!clips.has(element)) {
      const style = getComputedStyle(element);
      const hides = style.overflowX !== "visible" || style.overflowY !== "visible";
      clips.set(element, hides ? element.getBoundingClientRect() : null);
    }
    return clips.get(element);
  };
  const add = (rect: DOMRect, from: Element | null) => {
    let x0 = rect.left;
    let y0 = Math.max(rect.top, base.top);
    let x1 = rect.right;
    let y1 = Math.min(rect.bottom, base.bottom);
    for (let el = from; el && el !== canvas; el = el.parentElement) {
      const clip = clipOf(el);
      if (!clip) continue;
      x0 = Math.max(x0, clip.left);
      y0 = Math.max(y0, clip.top);
      x1 = Math.min(x1, clip.right);
      y1 = Math.min(y1, clip.bottom);
    }
    if (x1 - x0 < 1 || y1 - y0 < 1) return;
    left = Math.min(left, x0);
    top = Math.min(top, y0);
    right = Math.max(right, x1);
    bottom = Math.max(bottom, y1);
  };
  // The canvas itself stays transparent until it is framed, so the check stops below it.
  const hiddenCache = new Map<Element, boolean>();
  const hidden = (element: Element): boolean => {
    if (element === canvas) return false;
    let result = hiddenCache.get(element);
    if (result === undefined) {
      const style = getComputedStyle(element);
      result =
        style.opacity === "0" ||
        style.visibility === "hidden" ||
        (element.parentElement ? hidden(element.parentElement) : false);
      hiddenCache.set(element, result);
    }
    return result;
  };
  const walker = document.createTreeWalker(canvas, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (
    let node = walker.nextNode(), seen = 0;
    node && seen < 800;
    node = walker.nextNode(), seen++
  ) {
    if (node.nodeType === Node.TEXT_NODE) {
      if (!node.textContent?.trim()) continue;
      range.selectNodeContents(node);
      add(range.getBoundingClientRect(), node.parentElement);
    } else if (paints(node as Element) && !hidden(node as Element)) {
      // Hidden shapes, such as a hover arrow waiting off to one side, are not what the tile
      // shows. Hidden text still counts: it is usually mid-entrance and about to appear.
      // An element is clipped by its ancestors, not by its own overflow.
      add((node as Element).getBoundingClientRect(), (node as Element).parentElement);
    }
  }
  if (right <= left || bottom <= top) return null;
  return {
    x: (left - base.left) / scale,
    y: (top - base.top) / scale,
    width: (right - left) / scale,
    height: (bottom - top) / scale,
  };
}

function union(a: Box | null, b: Box | null): Box | null {
  if (!a || !b) return a ?? b;
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
}

class PreviewBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <span className="text-xs text-muted-foreground">Open example to preview</span>
    ) : (
      this.props.children
    );
  }
}

/** How long a tile stays live after the pointer leaves, so passing back over it is instant. */
const LIVE_LINGER_MS = 1500;
// A pointer has to rest on a recorded tile this long before its live example mounts, so a
// pointer sweeping across the grid does not mount every tile it passes.
const HOVER_INTENT_MS = 150;

/**
 * Whether this visitor gets loops at all: not with a data saver or on a very slow connection,
 * where the poster stands in. Read once, on the client.
 */
function wantsLoops() {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  return !connection?.saveData && !/(^|-)2g$/.test(connection?.effectiveType ?? "");
}

/** Whether the device has a real hover. Touch screens keep the loop; a tap opens the docs. */
function canHover() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

/**
 * Set by the preview recorder, which films the live examples themselves. Read on the client only.
 */
function forceLive() {
  return document.documentElement.dataset.livePreviews === "true";
}

export const LibraryPreview = memo(function LibraryPreview({
  item,
  preserveState = false,
  framing,
}: {
  item: LibraryComponent;
  preserveState?: boolean;
  framing?: PreviewFraming;
}) {
  const ref = useRef<HTMLElement>(null);
  // Live examples and loops run only for tiles on screen, plus a short margin. Galleries that
  // reposition the same examples can keep them once loaded.
  const near = useInView(ref, { margin: "100px", once: preserveState });
  // A screen ahead, the story's code starts downloading so it mounts without waiting.
  const ahead = useInView(ref, { margin: "100% 0px", once: true });
  const media = getPreviewMedia(item.story);
  const reduceMotion = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const theme: PreviewTheme = resolvedTheme === "dark" ? "dark" : "light";
  const [hovered, setHovered] = useState(false);
  const intent = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [loops, setLoops] = useState(true);
  useEffect(() => setLoops(wantsLoops()), []);
  const [recorded, setRecorded] = useState(Boolean(media));
  // Whether the live example is mounted. It follows `wantLive` through the idle queue.
  const [live, setLive] = useState(false);
  const [frame, setFrame] = useState<[number, number] | null>(null);
  // Undefined until measured; null when nothing could be measured, which keeps the canvas size.
  const [content, setContent] = useState<Box | null>();
  // True once the entrance samples are taken and the frame will not move again.
  const [settled, setSettled] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const {
    size: [width, height],
    offsetY = 0,
    surface,
    edgeToEdge,
    fill,
    maxScale = 1,
  } = framing ?? getPreviewFraming(item);

  useEffect(() => {
    if (media && forceLive()) setRecorded(false);
  }, [media]);

  // The recorder remounts an example to film its entrance from the first frame. The tile keeps
  // its framing, so only the example starts over.
  const [take, setTake] = useState(0);
  useEffect(() => {
    if (!forceLive()) return;
    const remount = (event: Event) => {
      if ((event as CustomEvent<string>).detail === item.story) setTake((n) => n + 1);
    };
    window.addEventListener("preview:remount", remount);
    return () => window.removeEventListener("preview:remount", remount);
  }, [item.story]);

  // A recorded tile plays its loop and turns live under the pointer, so it can be tried in place.
  // A tile with no recording yet is live whenever it is on screen.
  const wantLive = recorded ? hovered && near : near;

  // A tile with no recording mounts its example as soon as it is near, so its code loads a
  // screen ahead. A recorded tile only needs the code under the pointer.
  useEffect(() => {
    if (ahead && !recorded) preloadStory(item.story);
  }, [ahead, recorded, item.story]);
  useEffect(() => () => clearTimeout(intent.current), []);

  useEffect(() => {
    if (wantLive === live) return;
    if (wantLive) {
      // The pointer is a request to see it now; everything else waits for an idle moment.
      if (hovered) {
        setLive(true);
        return;
      }
      return enqueuePreviewTask(
        () => setLive(true),
        () => distanceToViewport(ref.current),
      );
    }
    if (recorded && near) {
      const timer = setTimeout(() => setLive(false), LIVE_LINGER_MS);
      return () => clearTimeout(timer);
    }
    setLive(false);
    setContent(undefined);
    setSettled(false);
  }, [wantLive, live, hovered, recorded, near]);

  // Previews answer the pointer, so a tile can be played with in place. They stay out of the tab
  // order and the accessibility tree: the tile's name is its one way in, and a grid of live
  // demos would otherwise put every button and field inside them in the tab order.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!live || !canvas) return;
    const quiet = () => {
      for (const element of canvas.querySelectorAll<HTMLElement>(FOCUSABLE))
        if (element.tabIndex !== -1) element.tabIndex = -1;
    };
    quiet();
    const observer = new MutationObserver(quiet);
    observer.observe(canvas, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [live]);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      setFrame([entry.contentRect.width, entry.contentRect.height]);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // Measure what the story draws once it has rendered, then a few more times while its
  // entrance plays, keeping the union so a growing component never outgrows its tile. Each
  // measurement walks the example's tree, so it goes through the idle queue too.
  useEffect(() => {
    if (!live || edgeToEdge) return;
    let box: Box | null = null;
    let tries = 0;
    let samples = 0;
    let timer: ReturnType<typeof setTimeout>;
    let cancel = () => {};
    const later = (task: () => void, ms: number) => {
      timer = setTimeout(() => {
        cancel = enqueuePreviewTask(task, () => distanceToViewport(ref.current));
      }, ms);
    };
    const settle = () => {
      const canvas = canvasRef.current;
      // The first measurement only frames the opening moment: text mid-entrance is still offset
      // or scaled, which would pull the frame off center. Settled samples replace it.
      // A pointer on the example can open tooltips and menus; framing those would shift the
      // example under the pointer, so the frame holds while it is hovered.
      if (!canvas?.matches(":hover")) {
        const measured = canvas && measureContent(canvas);
        box = samples === 0 ? (measured ?? box) : union(box, measured);
        setContent(box);
      }
      if (++samples < 3) later(settle, 900);
      else setSettled(true);
    };
    const first = () => {
      const canvas = canvasRef.current;
      box = canvas && measureContent(canvas);
      // Stories load lazily; wait for something to draw before framing it.
      if (!box && ++tries < 30) {
        later(first, 80);
        return;
      }
      setContent(box);
      later(settle, 1200);
    };
    later(first, 60);
    return () => {
      clearTimeout(timer);
      cancel();
    };
  }, [live, edgeToEdge]);

  // Surfaces cover the whole tile body, with a hair of overscan so a scaled edge never leaves a
  // light seam at the tile's rounded corners. Everything else shares one inner margin and is
  // never enlarged past its real size.
  const fit = edgeToEdge ? 1.01 : PREVIEW_FILL;
  const box = content ?? { x: 0, y: 0, width, height };
  const scale = !frame
    ? 0.7
    : fill
      ? Math.max(frame[0] / box.width, frame[1] / box.height)
      : Math.min((frame[0] * fit) / box.width, (frame[1] * fit) / box.height, maxScale);
  // Move the measured content's center to the tile's center.
  const shiftX = content ? (width / 2 - (box.x + box.width / 2)) * scale : 0;
  const shiftY = content ? (height / 2 - (box.y + box.height / 2)) * scale : offsetY * scale;
  const framed = content !== undefined || edgeToEdge;
  // The recording stays up until the live example has framed itself, so a hover never flashes empty.
  const showMedia = recorded && media && near && resolvedTheme && !(live && framed);

  return (
    <section
      ref={ref}
      className="example-frame"
      data-edge-to-edge={edgeToEdge || undefined}
      data-fill={fill || undefined}
      data-preview={item.story}
      style={surface ? { background: surface } : undefined}
      aria-hidden="true"
      onPointerEnter={() => {
        if (!recorded || !canHover()) return;
        // The code starts loading at once; the example mounts if the pointer stays.
        preloadStory(item.story);
        intent.current = setTimeout(() => setHovered(true), HOVER_INTENT_MS);
      }}
      onPointerLeave={() => {
        clearTimeout(intent.current);
        setHovered(false);
      }}
    >
      {showMedia &&
        (media.video && !reduceMotion && loops ? (
          <video
            key={theme}
            className="example-media"
            src={media.video(theme)}
            poster={media.poster(theme)}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
          />
        ) : (
          // biome-ignore lint/performance/noImgElement: a remote still in a static export
          <img key={theme} className="example-media" src={media.poster(theme)} alt="" />
        ))}
      {live && (
        <div
          ref={canvasRef}
          className="example-canvas"
          // Demo links point at placeholder pages; a click in the gallery should not leave it.
          onClickCapture={(event) => {
            if ((event.target as Element).closest("a[href]")) event.preventDefault();
          }}
          data-framed={framed ? "" : undefined}
          data-settled={edgeToEdge || settled ? "" : undefined}
          style={{
            width,
            height,
            transform: `translate(-50%, -50%) translate(${shiftX}px, ${shiftY}px) scale(${scale})`,
          }}
        >
          <PreviewBoundary key={`${item.story}:${take}`}>
            <StoryRenderer name={item.story} showOtherStories={false} canvasOnly />
          </PreviewBoundary>
        </div>
      )}
    </section>
  );
});
