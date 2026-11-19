"use client";

import * as Tabs from "@radix-ui/react-tabs";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { StoryRenderer } from "@/components/component-preview";
import { ComponentStage, StageProvider } from "@/components/component-stage";
import { CopyForAI } from "@/components/copy-for-ai";
import { LibraryLink as Link, useSlidingPill } from "@/components/library-transitions";
import { getPlayground } from "@/components/playground/loader";

export function ComponentWorkbench({
  title,
  previewSize,
  stageSupport,
  description,
  story,
  sourceId,
  collection,
  category,
  categoryHref,
  guide,
  source,
  sourceCode,
  previous,
  next,
  markdownHref,
}: {
  title: string;
  previewSize: [number, number];
  stageSupport: { slow: boolean; reduceMotion: boolean };
  description: string;
  story: string;
  sourceId: string;
  collection: { title: string; href: string };
  category: string;
  categoryHref: string;
  guide: ReactNode;
  source?: ReactNode;
  sourceCode?: string;
  previous?: { title: string; href: string };
  next?: { title: string; href: string };
  markdownHref: string;
}) {
  const Playground = getPlayground(sourceId);
  const [panel, setPanel] = useState<"guide" | "source">("guide");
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
  return (
    <main id="main-content" className="component-workbench">
      <nav className="workbench-breadcrumb" aria-label="Component breadcrumb">
        <div className="flex min-w-0 items-center gap-3">
          <Link href={collection.href} className="workbench-collection-crumb">
            {collection.title}
          </Link>
          <span className="workbench-collection-crumb opacity-40">/</span>
          <Link href={categoryHref} className="flex items-center gap-2">
            {category}
          </Link>
          <span className="opacity-40">/</span>
          <span className="truncate">{title}</span>
        </div>
        <div className="flex gap-4">
          {previous && (
            <Link href={previous.href} aria-label={`Previous: ${previous.title}`}>
              <ChevronLeft size={18} aria-hidden="true" />
            </Link>
          )}
          {next && (
            <Link href={next.href} aria-label={`Next: ${next.title}`}>
              <ChevronRight size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
      </nav>
      <div className="workbench-panels">
        <header className="workbench-header">
          <h1 className="component-detail-title">{title}</h1>
          <p>{description}</p>
        </header>
        <StageProvider
          value={{ title, sourceId, size: previewSize, source: sourceCode, ...stageSupport }}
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
        <section className="workbench-information" aria-label="Component details">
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
                  Installation
                </Tabs.Trigger>
                {source && (
                  <Tabs.Trigger value="source" className="t-tab">
                    Source
                  </Tabs.Trigger>
                )}
              </Tabs.List>
              <CopyForAI markdownHref={markdownHref} />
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
                  {source}
                </Tabs.Content>
              )}
            </motion.div>
          </Tabs.Root>
        </section>
      </div>
    </main>
  );
}
