"use client";

import { useInView } from "motion/react";
import { Component, memo, type ReactNode, useEffect, useRef, useState } from "react";
import { StoryRenderer } from "@/components/component-preview";
import type { LibraryComponent } from "@/lib/component-library";
import { getPreviewFraming, type PreviewFraming } from "@/lib/component-preview-layout";

const PREVIEW_FILL = 0.84;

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

export const LibraryPreview = memo(function LibraryPreview({
  item,
  preserveState = false,
  interactive = false,
  framing,
}: {
  item: LibraryComponent;
  preserveState?: boolean;
  interactive?: boolean;
  framing?: PreviewFraming;
}) {
  const ref = useRef<HTMLElement>(null);
  // Galleries reposition the same examples. Once loaded, retain their state while
  // they move through the viewport; removed tiles still unmount normally.
  const inView = useInView(ref, { margin: "400px", once: preserveState });
  const [scale, setScale] = useState(0.7);
  const {
    size: [width, height],
    offsetY = 0,
    surface,
    edgeToEdge,
    maxScale = 1,
  } = framing ?? getPreviewFraming(item);
  useEffect(() => {
    if (interactive) ref.current?.focus({ preventScroll: true });
  }, [interactive]);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      // Every tile shares one inner margin and never enlarges a component past its real size.
      const fit = edgeToEdge ? 1 : PREVIEW_FILL;
      setScale(
        Math.min(
          (entry.contentRect.width * fit) / width,
          (entry.contentRect.height * fit) / height,
          maxScale,
        ),
      );
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [width, height, edgeToEdge, maxScale]);

  return (
    <section
      ref={ref}
      className="example-frame"
      data-edge-to-edge={edgeToEdge || undefined}
      data-preview={item.story}
      style={surface ? { background: surface } : undefined}
      inert={!interactive}
      aria-hidden={!interactive || undefined}
      aria-label={interactive ? `${item.title} interactive preview` : undefined}
      tabIndex={interactive ? 0 : undefined}
    >
      {inView && (
        <div
          className="example-canvas"
          style={{
            width,
            height,
            marginTop: offsetY * scale,
            transform: `translate(-50%, -50%) scale(${scale})`,
          }}
        >
          <PreviewBoundary key={item.story}>
            <StoryRenderer name={item.story} showOtherStories={false} canvasOnly />
          </PreviewBoundary>
        </div>
      )}
    </section>
  );
});
