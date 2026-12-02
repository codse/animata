import {
  Article,
  Browser,
  Cards,
  CursorClick,
  DeviceMobile,
  type Icon,
  Image,
  Square,
  SquaresFour,
  Textbox,
  TextT,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { PreviewScene } from "@/lib/preview-scenes";

type Scene = {
  label: string;
  Icon: Icon;
  /** The scene's canvas, fitted to the stage like a component's own size. */
  size?: (size: [number, number]) => [number, number];
  /** Places the specimen in the scene. */
  render?: (specimen: ReactNode, size: [number, number]) => ReactNode;
  /** Renders in a window this wide instead, so breakpoints fire. */
  frame?: number;
  /** With a height too, the window is a whole device screen, zoomed out to fit the stage. */
  frameHeight?: number;
};

/** Sample copy around a component. It reads as a page, and says nothing about the component. */
function SampleHeading({ eyebrow }: { eyebrow?: boolean }) {
  return (
    <>
      {eyebrow && <span className="scene-eyebrow">Product update</span>}
      <span className="scene-title">Ship the page this week</span>
    </>
  );
}

export const SCENES: Record<PreviewScene, Scene> = {
  canvas: { label: "Canvas", Icon: Square },
  display: { label: "Display", Icon: TextT },
  solo: { label: "Solo", Icon: CursorClick },
  single: { label: "Single", Icon: Square },
  hero: {
    label: "Hero",
    Icon: Browser,
    size: () => [960, 540],
    render: (specimen) => (
      <div className="scene scene-hero">
        <div className="scene-fill">{specimen}</div>
        <div className="scene-hero-copy">
          <div className="scene-hero-panel">
            <SampleHeading eyebrow />
            <p className="scene-text">
              Sample copy over the background, so contrast is judged behind real text.
            </p>
            <div className="scene-actions">
              <span className="scene-button" data-variant="primary">
                Get started
              </span>
              <span className="scene-button">Read the docs</span>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  tile: {
    label: "Card",
    Icon: Cards,
    size: () => [900, 360],
    render: (specimen) => (
      <div className="scene scene-tiles">
        <div className="scene-tile">
          <div className="scene-fill">{specimen}</div>
          <div className="scene-tile-copy">
            <strong>Analytics</strong>
            <span>Sample card on this background</span>
          </div>
        </div>
        <div className="scene-tile" data-plain>
          <div className="scene-tile-copy">
            <strong>Reports</strong>
            <span>Plain card beside it</span>
          </div>
        </div>
        <div className="scene-tile" data-plain>
          <div className="scene-tile-copy">
            <strong>Billing</strong>
            <span>Plain card beside it</span>
          </div>
        </div>
      </div>
    ),
  },
  mobile: { label: "Mobile", Icon: DeviceMobile, frame: 390, frameHeight: 844 },
  article: {
    label: "Article",
    Icon: Article,
    size: ([width, height]) => [Math.max(width, 720), height + 300],
    render: (specimen) => (
      <article className="scene scene-article">
        <span className="scene-eyebrow">Product update</span>
        <div className="scene-slot">{specimen}</div>
        <p className="scene-text">
          Sample copy under the effect shows how it sits in a page: next to body text, at the width
          of a column, with the rhythm of the paragraphs around it.
        </p>
        <p className="scene-text">A second paragraph keeps the page going below it.</p>
      </article>
    ),
  },
  photo: {
    label: "Photo",
    Icon: Image,
    size: ([width, height]) => [Math.max(width + 160, 720), Math.max(height + 120, 420)],
    render: (specimen) => (
      // Dark-mode styles apply inside, as they would on a dark image.
      <div className="scene scene-photo dark">
        <div className="scene-slot">{specimen}</div>
      </div>
    ),
  },
  card: {
    label: "Card",
    Icon: Cards,
    size: ([width, height]) => [Math.max(width + 120, 480), height + 260],
    render: (specimen) => (
      <div className="scene scene-center">
        <div className="scene-card">
          <span className="scene-eyebrow">Pro</span>
          <span className="scene-title">Everything in one plan</span>
          <p className="scene-text">Sample card copy, so the component is judged in a layout.</p>
          <div className="scene-slot">{specimen}</div>
        </div>
      </div>
    ),
  },
  form: {
    label: "Form",
    Icon: Textbox,
    size: ([width, height]) => [Math.max(width + 120, 520), height + 300],
    render: (specimen) => (
      <div className="scene scene-center">
        <div className="scene-card">
          <span className="scene-title">Sign in</span>
          <span className="scene-field">
            <span>Email</span>
            <span className="scene-input">you@example.com</span>
          </span>
          <span className="scene-field">
            <span>Password</span>
            <span className="scene-input">••••••••</span>
          </span>
          <div className="scene-slot">{specimen}</div>
        </div>
      </div>
    ),
  },
  grid: {
    label: "Grid",
    Icon: SquaresFour,
    size: ([width, height]) => [width * 3 + 48, height],
    render: (specimen, [width, height]) => (
      <div className="scene scene-grid" style={{ gridTemplateColumns: `repeat(3, ${width}px)` }}>
        {[0, 1, 2].map((index) => (
          <div key={index} style={{ width, height }}>
            {specimen}
          </div>
        ))}
      </div>
    ),
  },
};
