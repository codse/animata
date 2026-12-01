"use client";

import {
  ArrowCounterClockwise,
  Check,
  Copy,
  DeviceMobile,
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
  // The phone keeps its 390px layout and shrinks to fit a stage narrower than that.
  const phoneScale = useFitScale(canvas, [PHONE_WIDTH, 0], view === "phone");
  useSlowPlayback(viewport, slow);
  // A stage narrower than a phone opens at Phone width: the component's own small-screen layout
  // reads better there than its desktop layout shrunk to a third of its size.
  useLayoutEffect(() => {
    const width = canvas.current?.clientWidth;
    if (width && width < PHONE_WIDTH) setView("phone");
  }, []);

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
  // Copy code copies the component's source; a playground's usage snippet is the fallback.
  const copyCode = () => details?.source ?? getCode?.();
  const showPanel = Boolean(panel) && !panelHidden;
  const percent = Math.round(scale * 100);

  return (
    <section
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
              view === "desktop"
                ? { width: size[0] * scale, height: size[1] * scale }
                : { width: PHONE_WIDTH * phoneScale }
            }
          >
            <div
              ref={viewport}
              className="stage-viewport"
              data-reduce-motion={reduceMotion || undefined}
              style={
                view === "desktop"
                  ? { width: size[0], height: size[1], transform: `scale(${scale})` }
                  : {
                      width: PHONE_WIDTH,
                      height: `calc(100% / ${phoneScale})`,
                      transform: phoneScale < 1 ? `scale(${phoneScale})` : undefined,
                    }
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
            value={unCopied}
            onFocus={(event) => event.currentTarget.select()}
          />
        </div>
      )}
    </section>
  );
}
