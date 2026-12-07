"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import CarbonAds from "@/components/ads";
import {
  ComponentFilesProvider,
  formatSourceFiles,
  NO_DEPENDENCIES,
  type SourceDependencies,
  type SourceFile,
} from "@/components/component-files-context";
import { StoryRenderer } from "@/components/component-preview";
import { ComponentStage, StageProvider } from "@/components/component-stage";
import { CopyForAI } from "@/components/copy-for-ai";
import { HouseAd } from "@/components/house-ad";
import { useSlidingPill } from "@/components/library-transitions";
import { getPlayground } from "@/components/playground/loader";
import type { PreviewScene } from "@/lib/preview-scenes";

/** Set once the first component page has mounted: later pages arrive by client-side moves. */
let pageMounted = false;

function WorkbenchPage({
  sponsorInRail,
  title,
  previewSize,
  stageSupport,
  description,
  story,
  sourceId,
  guide,
  source,
  sourceCode,
  sourceFiles = [],
  dependencies = NO_DEPENDENCIES,
  markdownHref,
  demos,
}: {
  title: string;
  previewSize: [number, number];
  stageSupport: {
    slow: boolean;
    reduceMotion: boolean;
    responsive?: boolean;
    fill?: boolean;
    scenes?: PreviewScene[];
  };
  description: string;
  story: string;
  sourceId: string;
  guide: ReactNode;
  source?: ReactNode;
  sourceCode?: string;
  sourceFiles?: SourceFile[];
  dependencies?: SourceDependencies;
  markdownHref: string;
  /** Links to the live demos that use this component, shown under the preview. */
  demos?: ReactNode;
  sponsorInRail?: boolean;
}) {
  const Playground = getPlayground(sourceId);
  const [panel, setPanel] = useState<"guide" | "source">("guide");
  // The page that loads first renders its source with it (it is in the HTML). After a client-side
  // move, the hidden Source tab fills in once the browser is idle, so the move itself stays short.
  const [sourceMounted, setSourceMounted] = useState(!pageMounted);
  useEffect(() => {
    pageMounted = true;
    if (sourceMounted) return;
    const show = () => setSourceMounted(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(show, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(show, 300);
    return () => clearTimeout(id);
  }, [sourceMounted]);
  const [panelHeight, setPanelHeight] = useState<number>();
  const [keyboard, setKeyboard] = useState(false);
  const reducedMotion = useReducedMotion();
  const panelRef = useRef<HTMLDivElement>(null);
  // Measure the contents, then resize their wrapper without scaling text or code.
  // biome-ignore lint/correctness/useExhaustiveDependencies: The active panel changes after tab selection commits.
  useLayoutEffect(() => {
    const active = panelRef.current?.querySelector<HTMLElement>('[data-state="active"]');
    if (!active) return;
    const measure = () => setPanelHeight(active.getBoundingClientRect().height);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(active);
    return () => observer.disconnect();
  }, [panel]);
  const tabsRef = useSlidingPill(panel);
  const informationRef = useRef<HTMLElement>(null);
  const [requestedFile, setRequestedFile] = useState<{ path: string }>();
  // Opens the Source tab and brings the code itself into view, at one file when asked.
  const showSource = (path?: string) => {
    setPanel("source");
    if (path) setRequestedFile({ path });
    requestAnimationFrame(() => {
      const target =
        panelRef.current?.querySelector<HTMLElement>(
          ".workbench-source :is(.code-tabs, .code-window)",
        ) ?? informationRef.current;
      if (!target) return;
      // Scroll the page only: scrollIntoView would also shift the sliding panels sideways.
      const margin = Number.parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
      window.scrollTo({
        top: target.getBoundingClientRect().top + window.scrollY - margin,
        behavior: reducedMotion ? "auto" : "smooth",
      });
    });
  };
  // Every copy on the page gives the same thing: all the files, with what they need on top.
  const copyableSource = sourceFiles.length
    ? formatSourceFiles(sourceFiles, dependencies)
    : sourceCode;
  return (
    <>
      <header className="workbench-header">
        <div className="workbench-heading">
          <h1 className="component-detail-title">{title}</h1>
          <p>{description}</p>
        </div>
        <div className="workbench-sponsor">
          {sponsorInRail === false && (
            <CarbonAds
              placement="component"
              format="classic"
              fallback={<HouseAd source="component_house_ad" />}
            />
          )}
        </div>
      </header>
      <StageProvider
        value={{ title, sourceId, size: previewSize, source: copyableSource, ...stageSupport }}
      >
        {Playground ? (
          <Playground />
        ) : (
          <StoryRenderer
            name={story}
            showOtherStories={false}
            layout={({ preview, editor, footerAction }) => (
              <ComponentStage preview={preview} panel={editor} footerAction={footerAction} />
            )}
          />
        )}
      </StageProvider>
      {demos}
      <section
        ref={informationRef}
        className="workbench-information"
        aria-label="Component details"
      >
        <ComponentFilesProvider
          value={{
            files: sourceFiles,
            dependencies,
            showSource: source ? showSource : undefined,
            requestedFile,
          }}
        >
          <Tabs.Root
            value={panel}
            onValueChange={(value) => setPanel(value as "guide" | "source")}
            activationMode="manual"
            onPointerDownCapture={() => setKeyboard(false)}
            onKeyDownCapture={() => setKeyboard(true)}
          >
            <div className="workbench-tabs-row">
              <Tabs.List ref={tabsRef} aria-label="Detail panel" className="workbench-tabs t-tabs">
                <span className="t-tabs-pill" aria-hidden="true" />
                <Tabs.Trigger value="guide" className="t-tab">
                  Guide
                </Tabs.Trigger>
                {source && (
                  <Tabs.Trigger value="source" className="t-tab">
                    Source
                  </Tabs.Trigger>
                )}
              </Tabs.List>
              <CopyForAI
                markdownHref={markdownHref}
                title={title}
                sourceId={sourceId}
                sourceCode={copyableSource}
              />
            </div>
            <motion.div
              ref={panelRef}
              initial={false}
              animate={{ height: panelHeight ?? "auto" }}
              transition={{
                duration: keyboard || reducedMotion ? 0 : 0.25,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="workbench-panel-slide t-page-slide"
              data-page={panel === "guide" ? "1" : "2"}
              data-input={keyboard ? "keyboard" : "pointer"}
            >
              <Tabs.Content
                forceMount
                value="guide"
                inert={panel !== "guide"}
                aria-hidden={panel !== "guide"}
                className="workbench-guide docs-content t-page"
                data-page-id="1"
              >
                {guide}
              </Tabs.Content>
              {source && (
                <Tabs.Content
                  forceMount
                  value="source"
                  inert={panel !== "source"}
                  aria-hidden={panel !== "source"}
                  className="workbench-source docs-content t-page"
                  data-page-id="2"
                >
                  {sourceMounted || panel === "source" ? source : null}
                </Tabs.Content>
              )}
            </motion.div>
          </Tabs.Root>
        </ComponentFilesProvider>
      </section>
    </>
  );
}

type WorkbenchProps = Omit<Parameters<typeof WorkbenchPage>[0], "sponsorInRail">;

/**
 * The page frame and the sponsor rail stay mounted from one component page to the next; only the
 * page itself (keyed by component) is replaced, so the rail's ad is never torn down mid-visit.
 */
export function ComponentWorkbench(props: WorkbenchProps) {
  // CSS decides which sponsor box shows. Carbon serves one ad per page, so it loads only there.
  const mainRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const [sponsorInRail, setSponsorInRail] = useState<boolean>();
  useLayoutEffect(() => {
    const main = mainRef.current;
    if (!main) return;
    const check = () => setSponsorInRail(railRef.current?.offsetParent != null);
    check();
    const observer = new ResizeObserver(check);
    observer.observe(main);
    return () => observer.disconnect();
  }, []);
  return (
    <main ref={mainRef} id="main-content" className="component-workbench">
      <div className="workbench-panels">
        <WorkbenchPage key={props.sourceId} {...props} sponsorInRail={sponsorInRail} />
        {/* The sponsor is in view on load, as the ad network requires: in the rail beside the
            preview on a wide page, beside or under the title otherwise. Each box keeps its size
            before an ad arrives, so nothing moves when one loads. */}
        <aside ref={railRef} className="workbench-rail" aria-label="Sponsor">
          {sponsorInRail && (
            <CarbonAds
              placement="component_rail"
              format="cover"
              fallback={<HouseAd source="component_rail_house_ad" />}
            />
          )}
        </aside>
      </div>
    </main>
  );
}
