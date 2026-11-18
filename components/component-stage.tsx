"use client";

import {
  ArrowCounterClockwise,
  Check,
  Copy,
  CornersOut,
  DeviceMobile,
  Monitor,
  SidebarSimple,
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

function CopyCodeButton({
  getCode,
  onFail,
  className,
}: {
  getCode: () => string | undefined;
  onFail: (code: string) => void;
  className?: string;
}) {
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
    <button type="button" className={cn("stage-copy", className)} onClick={copy}>
      {state === "copied" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
      <span role="status">
        {state === "copied" ? "Copied" : state === "error" ? "Copy failed" : "Copy code"}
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
  const [fullStage, setFullStage] = useState(false);
  const [unCopied, setUnCopied] = useState<string>();
  const canvas = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const scale = useFitScale(canvas, size, view === "desktop");
  useSlowPlayback(viewport, slow);

  const replay = useCallback(() => setRevision((value) => value + 1), []);
  const copyCode = getCode ?? (() => details?.source);
  const showPanel = Boolean(panel) && !fullStage;
  const percent = Math.round(scale * 100);

  return (
    <section
      className="component-stage"
      data-panel={showPanel ? "open" : "closed"}
      aria-label={`${details?.title ?? "Component"} preview`}
    >
      <div className="stage-area">
        <div className="stage-controls">
          <button type="button" className="stage-icon" onClick={replay} aria-label="Replay">
            <ArrowCounterClockwise size={16} aria-hidden />
          </button>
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
          {view === "desktop" && percent < 100 && <span className="stage-scale">{percent}%</span>}
          <div className="stage-view" role="group" aria-label="Preview width">
            <button
              type="button"
              aria-label="Desktop"
              aria-pressed={view === "desktop"}
              onClick={() => setView("desktop")}
            >
              <Monitor size={16} aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Phone"
              aria-pressed={view === "phone"}
              onClick={() => setView("phone")}
            >
              <DeviceMobile size={16} aria-hidden />
            </button>
          </div>
          {panel && (
            <button
              type="button"
              className="stage-icon"
              aria-label={fullStage ? "Show props" : "Full stage"}
              aria-pressed={fullStage}
              onClick={() => setFullStage((value) => !value)}
            >
              {fullStage ? (
                <SidebarSimple size={16} aria-hidden />
              ) : (
                <CornersOut size={16} aria-hidden />
              )}
            </button>
          )}
          {!showPanel && <CopyCodeButton getCode={copyCode} onFail={setUnCopied} />}
        </div>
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
        <aside className="stage-panel" aria-label="Props">
          <h2>Props</h2>
          <div className="stage-panel-body">{panel}</div>
          <footer>
            <CopyCodeButton getCode={copyCode} onFail={setUnCopied} className="stage-copy-wide" />
            {footerAction}
          </footer>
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
