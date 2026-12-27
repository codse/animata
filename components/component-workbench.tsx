"use client";

import * as Tabs from "@radix-ui/react-tabs";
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
import { ProPlateAd } from "@/components/pro-ad";
import { ProBadge } from "@/components/pro-badge";
import { ProSource } from "@/components/pro-source";
import { useFirstInteraction } from "@/hooks/use-first-interaction";
import { useHasPro } from "@/hooks/use-has-pro";
import { whenIdle } from "@/lib/idle";
import type { PreviewScene } from "@/lib/preview-scenes";
import { formatProSource, useProSource } from "@/lib/pro-account";
import { proComponentView } from "@/lib/pro-metrics";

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
  pro = false,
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
  /** An Animata Pro component: no source on the page, a locked Source tab instead. */
  pro?: boolean;
}) {
  const Playground = getPlayground(sourceId);
  const [panel, setPanel] = useState<"guide" | "source">("guide");
  // The hidden Source tab fills in once the reader has engaged and the browser is idle (or when
  // it is opened), on the first page and after every move, so neither waits for its code.
  const [sourceMounted, setSourceMounted] = useState(false);
  const engaged = useFirstInteraction();
  // A Pro page has no source of its own. Members get it from their account, for the Source tab and
  // every copy button; everyone else sees how to install it, and no button that copies nothing.
  const proSource = useProSource(sourceId, pro && engaged);
  useEffect(() => {
    if (pro) proComponentView(sourceId);
  }, [pro, sourceId]);
  const sourcePanel = pro ? <ProSource sourceId={sourceId} {...proSource} /> : source;
  useEffect(() => {
    if (sourceMounted || !engaged) return;
    const show = () => setSourceMounted(true);
    return whenIdle(show, 2000, 300);
  }, [engaged, sourceMounted]);
  const [panelHeight, setPanelHeight] = useState<number>();
  const [keyboard, setKeyboard] = useState(false);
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
        behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    });
  };
  // Every copy on the page gives the same thing: all the files, with what they need on top.
  const copyableSource = pro
    ? formatProSource(proSource.result)
    : sourceFiles.length
      ? formatSourceFiles(sourceFiles, dependencies)
      : sourceCode;
  return (
    <>
      <header className="workbench-header">
        <div className="workbench-heading">
          <h1 className="component-detail-title">
            {title}
            {pro && <ProBadge className="component-detail-pro pro-badge-swoosh" />}
          </h1>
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
        value={{ title, sourceId, size: previewSize, source: copyableSource, pro, ...stageSupport }}
      >
        {Playground ? (
          <Playground />
        ) : (
          <StoryRenderer
            name={story}
            showOtherStories={false}
            layout={({ preview, editor, footerAction, loading }) => (
              <ComponentStage
                preview={preview}
                panel={editor}
                footerAction={footerAction}
                loading={loading}
              />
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
            showSource: source && !pro ? showSource : undefined,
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
                {sourcePanel && (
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
                pro={pro}
              />
            </div>
            {/* Height eases between tabs in CSS; keyboard input and reduced motion switch at once. */}
            <div
              ref={panelRef}
              style={{ height: panelHeight }}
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
              {sourcePanel && (
                <Tabs.Content
                  forceMount
                  value="source"
                  inert={panel !== "source"}
                  aria-hidden={panel !== "source"}
                  className="workbench-source docs-content t-page"
                  data-page-id="2"
                >
                  {sourceMounted || panel === "source" ? sourcePanel : null}
                </Tabs.Content>
              )}
            </div>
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
  const hasPro = useHasPro();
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
        {/* Shown on phone-width pages, above the sponsor under the preview: both have the same `order`,
            so this comes first. It is in the page from the start, so nothing below it moves. */}
        {!sponsorInRail && <ProPlateAd placement="component_pro" className="workbench-pro" />}
        <WorkbenchPage key={props.sourceId} {...props} sponsorInRail={sponsorInRail} />
        {/* The sponsor is in view on load, as the ad network requires: in the rail beside the
            preview on a wide page, beside or under the title otherwise. Each box keeps its size
            before an ad arrives, so nothing moves when one loads. */}
        <aside
          ref={railRef}
          className="workbench-rail"
          aria-label={hasPro ? "Animata Pro" : "Sponsor"}
        >
          {sponsorInRail && (
            <>
              <ProPlateAd placement="component_rail_pro" />
              {/* A box of its own, so views and clicks on the sponsor count apart from Pro's. */}
              <div>
                <CarbonAds
                  placement="component_rail"
                  format="cover"
                  fallback={<HouseAd source="component_rail_house_ad" />}
                />
              </div>
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
