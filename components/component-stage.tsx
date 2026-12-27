"use client";

import {
  ArrowCounterClockwise,
  Check,
  Copy,
  CornersIn,
  CornersOut,
  DeviceMobile,
  DeviceTablet,
  Monitor,
} from "@phosphor-icons/react";
import { MotionConfig } from "motion/react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { PreviewFrame } from "@/components/preview-frame";
import { SCENES } from "@/components/stage-scenes";
import { useFirstInteraction } from "@/hooks/use-first-interaction";
import type { PreviewScene } from "@/lib/preview-scenes";
import { proSourceCopy } from "@/lib/pro-metrics";
import { cn } from "@/lib/utils";
import "./component-stage.css";

const SLOW_RATE = 0.25;

/**
 * Window widths a responsive component is shown at. Each sits past the Tailwind breakpoint it is
 * meant to show (lg, md, below sm), so the layout matches what a visitor on that device gets.
 */
const VIEWS = {
  desktop: { width: Number.POSITIVE_INFINITY, label: "Desktop", Icon: Monitor },
  tablet: { width: 768, label: "Tablet", Icon: DeviceTablet },
  phone: { width: 390, label: "Phone", Icon: DeviceMobile },
} as const;
type View = keyof typeof VIEWS;

export type StageDetails = {
  title: string;
  sourceId: string;
  size: [number, number];
  slow: boolean;
  reduceMotion: boolean;
  /** The component changes its layout at breakpoints, so the stage offers window widths. */
  responsive?: boolean;
  /** The demo covers the whole stage, edge to edge, at the stage's own size. */
  fill?: boolean;
  /** Contexts the stage can show the component in, the first being the component alone. */
  scenes?: PreviewScene[];
  source?: string;
  /** An Animata Pro component: its source arrives later, and only for members. */
  pro?: boolean;
};

const StageContext = createContext<StageDetails | null>(null);
export const StageProvider = StageContext.Provider;

export function useStageDetails() {
  return useContext(StageContext);
}

/** Holds playback at a quarter speed, including animations that start later. */
function useSlowPlayback(element: HTMLElement | null, enabled: boolean) {
  useEffect(() => {
    if (!element || !enabled) return;
    let frame = 0;
    const hold = () => {
      for (const animation of element.getAnimations({ subtree: true })) {
        if (animation.playbackRate !== SLOW_RATE) animation.playbackRate = SLOW_RATE;
      }
      frame = requestAnimationFrame(hold);
    };
    frame = requestAnimationFrame(hold);
    return () => {
      cancelAnimationFrame(frame);
      for (const animation of element.getAnimations({ subtree: true })) {
        animation.playbackRate = 1;
      }
    };
  }, [element, enabled]);
}

/** Shrinks a preview to fit the stage, never enlarging it. */
function useFitScale(
  canvas: React.RefObject<HTMLElement | null>,
  size: [number, number],
  enabled: boolean,
) {
  const [scale, setScale] = useState(1);
  const [width, height] = size;
  useLayoutEffect(() => {
    const element = canvas.current;
    if (!element || !enabled) {
      setScale(1);
      return;
    }
    const measure = () => {
      const { clientWidth, clientHeight } = element;
      // A height of 0 fits by width alone.
      setScale(Math.min(1, clientWidth / width, height ? clientHeight / height : 1));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [canvas, width, height, enabled]);
  return scale;
}

const MIN_FRAME = 320;

/** Tracks an element's size. */
function useElementSize(target: React.RefObject<HTMLElement | null>, enabled: boolean) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useLayoutEffect(() => {
    const element = target.current;
    if (!element || !enabled) return;
    const measure = () =>
      setSize((last) =>
        last.width === element.clientWidth && last.height === element.clientHeight
          ? last
          : { width: element.clientWidth, height: element.clientHeight },
      );
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [target, enabled]);
  return size;
}

/**
 * The grip on the frame's right edge. The frame stays centred, so the pointer moves one edge and
 * the width changes twice as much. Arrow keys step it by 10px (50px with Shift).
 */
function ResizeHandle({
  width,
  max,
  onResize,
}: {
  width: number;
  max: number;
  onResize: (width: number) => void;
}) {
  const start = useRef<{ x: number; width: number }>(undefined);
  // A stage narrower than the minimum lets the frame shrink to fit it.
  const min = Math.min(MIN_FRAME, max);
  const clamp = (value: number) => Math.round(Math.max(min, Math.min(value, max)));
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Preview width"
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={width}
      tabIndex={0}
      className="stage-handle"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        start.current = { x: event.clientX, width };
      }}
      onPointerMove={(event) => {
        if (!start.current) return;
        onResize(clamp(start.current.width + (event.clientX - start.current.x) * 2));
      }}
      onPointerUp={() => {
        start.current = undefined;
      }}
      onPointerCancel={() => {
        start.current = undefined;
      }}
      onKeyDown={(event) => {
        const step = event.shiftKey ? 50 : 10;
        if (event.key === "ArrowLeft") onResize(clamp(width - step));
        else if (event.key === "ArrowRight") onResize(clamp(width + step));
        else return;
        event.preventDefault();
        event.stopPropagation();
      }}
    />
  );
}

type TooltipModule = typeof import("@/components/ui/tooltip");
let tooltips: TooltipModule | undefined;
let tooltipsRequested = false;
const tooltipListeners = new Set<() => void>();
let refocus: { controls: number; index: number } | null = null;

/** Loads the tooltip code the first time a pointer or focus reaches the controls. */
function loadTooltips() {
  if (tooltipsRequested) return;
  tooltipsRequested = true;
  import("@/components/ui/tooltip")
    .then((module) => {
      // Wrapping the controls in tooltips mounts them anew, so a focused control is focused again.
      const active = document.activeElement;
      const controls = active?.closest(".stage-controls");
      refocus = controls
        ? {
            controls: [...document.querySelectorAll(".stage-controls")].indexOf(controls),
            index: [...controls.querySelectorAll("button")].indexOf(active as never),
          }
        : null;
      tooltips = module;
      for (const listener of tooltipListeners) listener();
    })
    .catch(() => {
      tooltipsRequested = false;
    });
}

function useTooltips() {
  return useSyncExternalStore(
    (listener) => {
      tooltipListeners.add(listener);
      return () => tooltipListeners.delete(listener);
    },
    () => tooltips,
    () => undefined,
  );
}

/** Icon buttons say what they do on hover and focus, below the button. */
function Tip({ label, children }: { label: string; children: ReactNode }) {
  const module = useTooltips();
  if (!module) return children;
  const { Tooltip, TooltipContent, TooltipTrigger } = module;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom" className="stage-tip">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

/** The controls' tooltip provider, once the tooltip code is in; until then the bare controls. */
function TipProvider({ children }: { children: ReactNode }) {
  const module = useTooltips();
  const ready = useFirstInteraction();
  useEffect(() => {
    if (ready) loadTooltips();
  }, [ready]);
  useLayoutEffect(() => {
    if (!module || !refocus) return;
    const { controls, index } = refocus;
    refocus = null;
    if (document.activeElement !== document.body || index < 0) return;
    document
      .querySelectorAll(".stage-controls")
      [controls]?.querySelectorAll("button")
      [index]?.focus({ preventScroll: true });
  }, [module]);
  if (!module) return children;
  return <module.TooltipProvider delayDuration={300}>{children}</module.TooltipProvider>;
}

function CopyCodeButton({
  getCode,
  onFail,
  className,
  onClick,
  ...rest
}: {
  getCode: () => string | undefined;
  onFail: (code: string) => void;
} & React.ComponentProps<"button">) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  async function copy() {
    const code = getCode();
    // Copying nothing would wipe what is on the clipboard.
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setState("copied");
    } catch {
      setState("error");
      onFail(code);
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 2500);
  }
  return (
    <button
      type="button"
      {...rest}
      className={cn("stage-icon", className)}
      onClick={(event) => {
        onClick?.(event);
        void copy();
      }}
      aria-label="Copy code"
      data-copied={state === "copied" || undefined}
    >
      {state === "copied" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      <span role="status" className="sr-only">
        {state === "copied" ? "Copied" : state === "error" ? "Copy failed" : ""}
      </span>
    </button>
  );
}

export function ComponentStage({
  preview,
  panel,
  footerAction,
  getCode,
  replayKey = 0,
  loading = false,
}: {
  preview: ReactNode;
  /** The demo is still loading: the preview frame shows the sweep. */
  loading?: boolean;
  panel?: ReactNode;
  footerAction?: ReactNode;
  getCode?: () => string | undefined;
  replayKey?: number;
}) {
  const details = useStageDetails();
  const size = details?.size ?? [440, 380];
  const [revision, setRevision] = useState(0);
  const [slow, setSlow] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const responsive = Boolean(details?.responsive);
  const [view, setView] = useState<View>("desktop");
  // A width dragged by hand replaces the preset until a preset is picked again.
  const [dragged, setDragged] = useState<number>();
  const scenes = details?.scenes ?? [];
  const [scene, setScene] = useState<PreviewScene | undefined>(scenes[0]);
  const sceneDef = scene ? SCENES[scene] : undefined;
  // A scene with a window width renders in a frame, like a responsive component.
  const framed = responsive || Boolean(sceneDef?.frame);
  // Fill applies to the component on its own; the context scenes keep their own layout.
  const fill = Boolean(details?.fill) && scene === scenes[0];
  // Full screen: the stage lifts out of the page into an overlay, with the same tree inside, so
  // props and playback carry over. The page keeps its height behind it.
  const [expanded, setExpanded] = useState(false);
  const stage = useRef<HTMLElement>(null);
  const [placeholder, setPlaceholder] = useState(0);
  const toggleExpanded = () => {
    if (!expanded) setPlaceholder(stage.current?.offsetHeight ?? 0);
    setExpanded((value) => !value);
  };
  useEffect(() => {
    if (!expanded) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setExpanded(false);
    };
    window.addEventListener("keydown", close);
    document.documentElement.dataset.stageExpanded = "";
    return () => {
      window.removeEventListener("keydown", close);
      delete document.documentElement.dataset.stageExpanded;
    };
  }, [expanded]);
  const [unCopied, setUnCopied] = useState<string>();
  const canvas = useRef<HTMLDivElement>(null);
  const sceneSize = sceneDef?.size?.(size) ?? size;
  const scale = useFitScale(canvas, sceneSize, !framed && !fill);
  // The frame renders at full size, never scaled: Desktop fills the stage, Tablet and Phone are
  // their device widths, and the handle on its edge drags any width in between.
  // The handle needs room beside the frame, so the widest frame stops short of the canvas edge.
  const canvasBox = useElementSize(canvas, framed || fill);
  const canvasWidth = Math.max(0, canvasBox.width - 24);
  // A device scene is a whole screen, zoomed out until all of it fits the stage.
  const device = sceneDef?.frame && sceneDef.frameHeight ? sceneDef : undefined;
  const deviceScale = device?.frame
    ? Math.min(1, canvasBox.height / (device.frameHeight ?? 1), canvasBox.width / device.frame)
    : 1;
  const frameWidth = Math.round(
    device?.frame ??
      Math.min(sceneDef?.frame ?? Math.max(MIN_FRAME, dragged ?? VIEWS[view].width), canvasWidth),
  );
  const pickView = (key: View) => {
    setDragged(undefined);
    setView(key);
  };
  // Slow playback follows the viewport, which moves into a new frame when the width changes.
  const [viewportNode, setViewportNode] = useState<HTMLDivElement | null>(null);
  useSlowPlayback(viewportNode, slow);
  // On a phone-sized stage a responsive component opens at Phone width, the layout a visitor on
  // that phone would get, instead of its desktop layout shrunk to a third of its size.
  useLayoutEffect(() => {
    // The same width the stylesheet's narrow-stage rule reads: the stage area, not the canvas.
    const width = canvas.current?.parentElement?.clientWidth;
    if (responsive && width && width <= 560) setView("phone");
  }, [responsive]);
  // Set in the same pass as the measurements above, so the first frame after hydration already
  // has the fitted size, and the server's HTML never shows a preview at a guessed size.
  const [measured, setMeasured] = useState(false);
  useLayoutEffect(() => setMeasured(true), []);

  // A label cut short by its row shows its full name on hover.
  const titleCutLabels = useCallback((body: HTMLDivElement | null) => {
    if (!body) return;
    const update = () => {
      for (const label of body.querySelectorAll<HTMLElement>(".dialkit-labeled-control-label")) {
        if (label.scrollWidth > label.clientWidth) label.title = label.textContent ?? "";
        else label.removeAttribute("title");
      }
    };
    const observer = new ResizeObserver(update);
    observer.observe(body);
    return () => observer.disconnect();
  }, []);
  const replay = useCallback(() => setRevision((value) => value + 1), []);
  // The scene is in the address, so a shared link opens the same view.
  // The page's scene list is fixed while it is open, so this reads the address once.
  const offered = details?.scenes;
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("preview");
    const match = offered?.find((item) => item === asked);
    if (match) setScene(match);
  }, [offered]);
  const pickScene = (next: PreviewScene) => {
    setScene(next);
    const url = new URL(window.location.href);
    if (next === scenes[0]) url.searchParams.delete("preview");
    else url.searchParams.set("preview", next);
    window.history.replaceState(window.history.state, "", url);
  };
  // Copy code copies the component's source; a playground's usage snippet is the fallback.
  const copyCode = () => details?.source ?? getCode?.();
  const canCopy = Boolean(details?.source || (getCode && !details?.pro));
  const showPanel = Boolean(panel);
  const readout: [number, number] | undefined = framed
    ? canvasWidth > 0
      ? [frameWidth, Math.round(device?.frameHeight ?? canvasBox.height)]
      : undefined
    : fill
      ? canvasBox.width > 0
        ? [canvasBox.width, canvasBox.height]
        : undefined
      : sceneSize;
  const zoom = Math.round((framed ? deviceScale : scale) * 100);
  const specimen = (
    <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
      <div key={`${revision}-${replayKey}`} className="stage-specimen">
        {preview}
      </div>
    </MotionConfig>
  );

  return (
    <>
      {expanded && (
        <>
          <div aria-hidden style={{ height: placeholder }} />
          <div className="stage-backdrop" aria-hidden onClick={() => setExpanded(false)} />
        </>
      )}
      <section
        ref={stage}
        className="component-stage"
        data-expanded={expanded || undefined}
        data-fill={fill || undefined}
        data-loading={loading || undefined}
        data-panel={showPanel ? "open" : "closed"}
        aria-label={`${details?.title ?? "Component"} preview`}
      >
        {/* The controls sit on the tray above the preview, like the props below it: the view on the
          left, what you do with it on the right. */}
        <TipProvider>
          {/* biome-ignore lint/a11y/noStaticElementInteractions: a load hint for the tooltips. */}
          <div className="stage-controls" onPointerEnter={loadTooltips} onFocus={loadTooltips}>
            <div className="stage-controls-group stage-controls-address">
              {responsive && (
                <div className="stage-view stage-widths" role="group" aria-label="Window width">
                  {(Object.keys(VIEWS) as View[]).map((key) => {
                    const { label, width, Icon } = VIEWS[key];
                    return (
                      <Tip
                        key={key}
                        label={Number.isFinite(width) ? `${label}, ${width}px` : label}
                      >
                        <button
                          type="button"
                          aria-label={label}
                          // Nothing shows as picked until the stage is measured, so a phone
                          // opens on Phone without Desktop lighting up first.
                          aria-pressed={measured && dragged === undefined && view === key}
                          onClick={() => pickView(key)}
                        >
                          <Icon size={16} aria-hidden />
                        </button>
                      </Tip>
                    );
                  })}
                </div>
              )}
              {scenes.length > 0 && (
                <div className="stage-view" role="group" aria-label="Preview">
                  {scenes.map((key) => {
                    const { label, Icon } = SCENES[key];
                    return (
                      <Tip key={key} label={label}>
                        <button
                          type="button"
                          aria-label={label}
                          aria-pressed={scene === key}
                          onClick={() => pickScene(key)}
                        >
                          <Icon size={16} aria-hidden />
                        </button>
                      </Tip>
                    );
                  })}
                </div>
              )}
              {/* What the component is rendered at, and how far it is shrunk to fit. */}
              {readout && (
                <span className="stage-size">
                  {readout[0]} × {readout[1]}
                </span>
              )}
              {zoom < 100 && (
                <span className="stage-zoom" title="Shrunk to fit the stage">
                  {zoom}%
                </span>
              )}
            </div>
            <div className="stage-controls-group">
              {details?.slow && (
                <button
                  type="button"
                  className="stage-toggle"
                  aria-pressed={slow}
                  onClick={() => setSlow((value) => !value)}
                >
                  Slow
                </button>
              )}
              {details?.reduceMotion && (
                <button
                  type="button"
                  className="stage-toggle"
                  aria-pressed={reduceMotion}
                  onClick={() => setReduceMotion((value) => !value)}
                >
                  Reduce motion
                </button>
              )}
              <Tip label={expanded ? "Exit full screen" : "Full screen"}>
                <button
                  type="button"
                  className="stage-icon"
                  aria-label="Full screen"
                  aria-pressed={expanded}
                  onClick={toggleExpanded}
                >
                  {expanded ? (
                    <CornersIn size={16} aria-hidden />
                  ) : (
                    <CornersOut size={16} aria-hidden />
                  )}
                </button>
              </Tip>
              <Tip label="Replay">
                <button type="button" className="stage-icon" onClick={replay} aria-label="Replay">
                  <ArrowCounterClockwise size={16} aria-hidden />
                </button>
              </Tip>
              {canCopy && (
                <Tip label="Copy code">
                  <CopyCodeButton
                    getCode={copyCode}
                    onClick={details?.pro ? () => proSourceCopy(details.sourceId) : undefined}
                    onFail={setUnCopied}
                    // It arrives late on a Pro page. First in the row, it moves no other button.
                    className={details?.pro ? "-order-1" : undefined}
                  />
                </Tip>
              )}
            </div>
          </div>
        </TipProvider>
        <div className="stage-area">
          {loading && (
            // Outside the preview, so it is there from the first paint even when the demo
            // renders in a frame.
            <span className="stage-loading-status" role="status">
              Loading demo
            </span>
          )}
          <div
            className="stage-canvas"
            ref={canvas}
            data-view={framed ? "frame" : undefined}
            data-scene={scene}
            data-fill={fill || undefined}
          >
            {!measured ? (
              // The server can't know the canvas's width, so its HTML centers the loading state in
              // the whole canvas. The fitted preview replaces it before the first paint after
              // hydration, so nothing on the page moves.
              <div key="pending" className="stage-specimen stage-pending">
                {preview}
              </div>
            ) : framed ? (
              // A real window at the chosen width, so the component's breakpoints fire as they
              // would on that device. It scrolls inside, like the device would.
              <div
                key="frame"
                className="stage-fit"
                style={
                  device?.frameHeight
                    ? {
                        width: frameWidth * deviceScale,
                        height: device.frameHeight * deviceScale,
                      }
                    : { width: frameWidth }
                }
              >
                <PreviewFrame
                  title={`${details?.title ?? "Component"} at ${frameWidth}px wide`}
                  className="stage-frame"
                  style={
                    device?.frameHeight
                      ? {
                          width: frameWidth,
                          height: device.frameHeight,
                          transform: `scale(${deviceScale})`,
                        }
                      : undefined
                  }
                >
                  <div
                    ref={setViewportNode}
                    className="stage-viewport"
                    data-scene={scene}
                    data-fill={fill || undefined}
                    data-reduce-motion={reduceMotion || undefined}
                  >
                    {specimen}
                  </div>
                </PreviewFrame>
                {responsive && !sceneDef?.frame && (
                  <ResizeHandle
                    width={frameWidth}
                    max={canvasWidth}
                    onResize={(width) => setDragged(width)}
                  />
                )}
              </div>
            ) : (
              <div
                key="fit"
                className="stage-fit"
                style={
                  fill ? undefined : { width: sceneSize[0] * scale, height: sceneSize[1] * scale }
                }
              >
                <div
                  ref={setViewportNode}
                  className="stage-viewport"
                  data-scene={scene}
                  data-reduce-motion={reduceMotion || undefined}
                  style={
                    fill
                      ? undefined
                      : {
                          width: sceneSize[0],
                          height: sceneSize[1],
                          transform: `scale(${scale})`,
                        }
                  }
                >
                  {sceneDef?.render ? sceneDef.render(specimen, size) : specimen}
                </div>
              </div>
            )}
          </div>
        </div>
        {showPanel && (
          // Under the preview, never over the component.
          <aside className="stage-panel" aria-label="Props">
            <header className="stage-panel-header">
              <h2>Props</h2>
              {footerAction && <div className="stage-panel-action">{footerAction}</div>}
            </header>
            <div ref={titleCutLabels} className="stage-panel-body">
              {panel}
            </div>
          </aside>
        )}
        {unCopied !== undefined && (
          <div className="stage-fallback">
            <div>
              <p>Copy failed. Select the code below.</p>
              <button type="button" className="stage-reset" onClick={() => setUnCopied(undefined)}>
                Close
              </button>
            </div>
            <textarea
              readOnly
              aria-label="Component code"
              value={unCopied ?? ""}
              onFocus={(event) => event.currentTarget.select()}
            />
          </div>
        )}
      </section>
    </>
  );
}
