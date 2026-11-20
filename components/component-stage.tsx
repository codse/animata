"use client";

import {
  ArrowCounterClockwise,
  Check,
  Copy,
  DeviceMobile,
  DotsSixVertical,
  Monitor,
  SlidersHorizontal,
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
} from "react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import "./component-stage.css";

const SLOW_RATE = 0.25;
const PHONE_WIDTH = 390;

export type StageDetails = {
  title: string;
  sourceId: string;
  size: [number, number];
  slow: boolean;
  reduceMotion: boolean;
  source?: string;
};

const StageContext = createContext<StageDetails | null>(null);
export const StageProvider = StageContext.Provider;

export function useStageDetails() {
  return useContext(StageContext);
}

/** Holds playback at a quarter speed, including animations that start later. */
function useSlowPlayback(target: React.RefObject<HTMLElement | null>, enabled: boolean) {
  useEffect(() => {
    const element = target.current;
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
  }, [target, enabled]);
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
      setScale(Math.min(1, clientWidth / width, clientHeight / height));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [canvas, width, height, enabled]);
  return scale;
}

type Offset = { x: number; y: number };
const STAGE_INSET = 16;
const KEY_STEP = 16;
// Where the reader left the props panel. Module scope, so it stays put while they page through
// components; a reload starts it back in the corner.
let lastOffset: Offset = { x: 0, y: 0 };

/**
 * Lets the floating props panel be dragged by its handle, kept inside the stage. The offset is a
 * translate from the panel's corner anchor, so with no offset it sits where CSS puts it.
 */
function useDraggablePanel(
  stage: React.RefObject<HTMLElement | null>,
  panel: React.RefObject<HTMLElement | null>,
) {
  const [offset, setOffset] = useState<Offset>(lastOffset);
  const current = useRef(offset);
  current.current = offset;

  /** Floating only: below the narrow-stage breakpoint the panel stacks and does not move. */
  const floating = useCallback(
    () => Boolean(panel.current && getComputedStyle(panel.current).position === "absolute"),
    [panel],
  );

  const clamp = useCallback(
    (next: Offset): Offset => {
      const stageBox = stage.current?.getBoundingClientRect();
      const panelBox = panel.current?.getBoundingClientRect();
      if (!stageBox || !panelBox) return next;
      // The panel's rect without the offset applied.
      const left = panelBox.left - current.current.x;
      const top = panelBox.top - current.current.y;
      const clampAxis = (value: number, min: number, max: number) =>
        Math.round(Math.min(Math.max(value, min), Math.max(min, max)));
      return {
        x: clampAxis(
          next.x,
          stageBox.left + STAGE_INSET - left,
          stageBox.right - STAGE_INSET - (left + panelBox.width),
        ),
        y: clampAxis(
          next.y,
          stageBox.top + STAGE_INSET - top,
          stageBox.bottom - STAGE_INSET - (top + panelBox.height),
        ),
      };
    },
    [stage, panel],
  );

  const place = useCallback(
    (next: Offset) => {
      const clamped = clamp(next);
      lastOffset = clamped;
      setOffset(clamped);
    },
    [clamp],
  );

  // A smaller stage or a taller panel pulls it back inside.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      if (floating()) place(current.current);
    });
    observer.observe(element);
    if (panel.current) observer.observe(panel.current);
    return () => observer.disconnect();
  }, [stage, panel, floating, place]);

  const dragProps = {
    onPointerDown(event: React.PointerEvent<HTMLElement>) {
      if (event.button !== 0 || !floating()) return;
      const start = { x: event.clientX, y: event.clientY, offset: current.current };
      const handle = event.currentTarget;
      handle.setPointerCapture(event.pointerId);
      handle.dataset.dragging = "";
      const move = (moveEvent: PointerEvent) =>
        place({
          x: start.offset.x + moveEvent.clientX - start.x,
          y: start.offset.y + moveEvent.clientY - start.y,
        });
      const end = () => {
        delete handle.dataset.dragging;
        handle.removeEventListener("pointermove", move);
        handle.removeEventListener("pointerup", end);
        handle.removeEventListener("pointercancel", end);
      };
      handle.addEventListener("pointermove", move);
      handle.addEventListener("pointerup", end);
      handle.addEventListener("pointercancel", end);
    },
    onDoubleClick() {
      place({ x: 0, y: 0 });
    },
  };
  const keyProps = {
    onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
      if (!floating()) return;
      const step = event.shiftKey ? KEY_STEP * 4 : KEY_STEP;
      const moves: Record<string, Offset> = {
        ArrowLeft: { x: -step, y: 0 },
        ArrowRight: { x: step, y: 0 },
        ArrowUp: { x: 0, y: -step },
        ArrowDown: { x: 0, y: step },
      };
      if (event.key === "Home") {
        event.preventDefault();
        place({ x: 0, y: 0 });
        return;
      }
      const delta = moves[event.key];
      if (!delta) return;
      event.preventDefault();
      place({ x: current.current.x + delta.x, y: current.current.y + delta.y });
    },
  };

  return { offset, dragProps, keyProps };
}

/** Icon buttons say what they do on hover and focus, below the button. */
function Tip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="bottom" className="stage-tip">
        {label}
      </TooltipContent>
    </Tooltip>
  );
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
    const code = getCode() ?? "";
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
}: {
  preview: ReactNode;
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
  const [view, setView] = useState<"desktop" | "phone">("desktop");
  const [panelHidden, setPanelHidden] = useState(false);
  const [unCopied, setUnCopied] = useState<string>();
  const canvas = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const scale = useFitScale(canvas, size, view === "desktop");
  const stage = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const { offset, dragProps, keyProps } = useDraggablePanel(stage, panelRef);
  useSlowPlayback(viewport, slow);

  const replay = useCallback(() => setRevision((value) => value + 1), []);
  const copyCode = getCode ?? (() => details?.source);
  const showPanel = Boolean(panel) && !panelHidden;
  const percent = Math.round(scale * 100);

  return (
    <section
      ref={stage}
      className="component-stage"
      data-panel={showPanel ? "open" : "closed"}
      aria-label={`${details?.title ?? "Component"} preview`}
    >
      <div className="stage-area">
        {/* Left: what you see (replay, width, playback). Right: what you do (copy, tweak). Neither
            group moves when the props panel opens or closes. */}
        <TooltipProvider delayDuration={300}>
          <div className="stage-controls">
            <div className="stage-controls-group">
              <Tip label="Replay">
                <button type="button" className="stage-icon" onClick={replay} aria-label="Replay">
                  <ArrowCounterClockwise size={16} aria-hidden />
                </button>
              </Tip>
              <div className="stage-view" role="group" aria-label="Preview width">
                <Tip label="Desktop width">
                  <button
                    type="button"
                    aria-label="Desktop"
                    aria-pressed={view === "desktop"}
                    onClick={() => setView("desktop")}
                  >
                    <Monitor size={16} aria-hidden />
                  </button>
                </Tip>
                <Tip label="Phone width">
                  <button
                    type="button"
                    aria-label="Phone"
                    aria-pressed={view === "phone"}
                    onClick={() => setView("phone")}
                  >
                    <DeviceMobile size={16} aria-hidden />
                  </button>
                </Tip>
              </div>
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
              {view === "desktop" && percent < 100 && (
                <span className="stage-scale">{percent}%</span>
              )}
            </div>
            <div className="stage-controls-group">
              <Tip label="Copy code">
                <CopyCodeButton getCode={copyCode} onFail={setUnCopied} />
              </Tip>
              {panel && (
                <Tip label={showPanel ? "Hide props" : "Show props"}>
                  <button
                    type="button"
                    className="stage-icon"
                    aria-label="Props"
                    aria-pressed={showPanel}
                    onClick={() => setPanelHidden((value) => !value)}
                  >
                    <SlidersHorizontal size={16} aria-hidden />
                  </button>
                </Tip>
              )}
            </div>
          </div>
        </TooltipProvider>
        <div className="stage-canvas" ref={canvas} data-view={view}>
          <div
            className="stage-fit"
            style={
              view === "desktop" ? { width: size[0] * scale, height: size[1] * scale } : undefined
            }
          >
            <div
              ref={viewport}
              className="stage-viewport"
              data-reduce-motion={reduceMotion || undefined}
              style={
                view === "desktop"
                  ? { width: size[0], height: size[1], transform: `scale(${scale})` }
                  : { width: PHONE_WIDTH }
              }
            >
              <MotionConfig reducedMotion={reduceMotion ? "always" : "user"}>
                <div key={`${revision}-${replayKey}`} className="stage-specimen">
                  {preview}
                </div>
              </MotionConfig>
            </div>
          </div>
        </div>
      </div>
      {showPanel && (
        // Floats over the preview at the height its controls need; drag it by the header.
        <aside
          ref={panelRef}
          className="stage-panel"
          aria-label="Props"
          style={{ translate: `${offset.x}px ${offset.y}px` }}
        >
          {/* The whole header is the pointer drag area; the grip button is its keyboard equivalent. */}
          <header className="stage-panel-handle" {...dragProps}>
            <button
              type="button"
              className="stage-panel-grip"
              aria-label="Move props panel"
              aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight Home"
              {...keyProps}
            >
              <DotsSixVertical size={14} aria-hidden />
            </button>
            <h2>Props</h2>
            {footerAction && <div className="stage-panel-action">{footerAction}</div>}
          </header>
          <div className="stage-panel-body">{panel}</div>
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
            value={unCopied}
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      )}
    </section>
  );
}
