"use client";

import React, { Fragment } from "react";

import { Icons } from "@/components/icons";
import { numberRange } from "@/components/playground/dial-range";
import { PreviewBoundary } from "@/components/playground/preview-boundary";
import { engageNow, useFirstInteraction } from "@/hooks/use-first-interaction";
import { publishedStoryLoaders } from "@/lib/generated/published-loaders";
import { storyPropCounts } from "@/lib/generated/story-props";
import { cn } from "@/lib/utils";
import "@/components/playground/playground.css";

interface ComponentPreviewProps extends React.HTMLAttributes<HTMLDivElement> {
  name: string;
  /** When false, hides the demo file's other exports (e.g. blog grids). Default true. */
  showOtherStories?: boolean | string;
}

function shouldShowOtherStories(value?: boolean | string): boolean {
  return value !== false && value !== "false" && value !== "0";
}

// Categories with hyphens must come first so they match before single-word prefixes
const CATEGORIES = [
  "bento-grid",
  "background",
  "button",
  "card",
  "carousel",
  "cursor",
  "faq",
  "features",
  "graphs",
  "hero",
  "image",
  "inputs",
  "list",
  "loading",
  "motion",
  "navigation",
  "overlay",
  "pricing",
  "scroll",
  "text",
  "widget",
];

function storyIdToPath(name: string): string {
  const [idPart] = name.split("--");
  for (const cat of CATEGORIES) {
    if (idPart.startsWith(`${cat}-`)) {
      return `${cat}/${idPart.slice(cat.length + 1)}`;
    }
  }
  const first = idPart.indexOf("-");
  if (first === -1) return idPart;
  return `${idPart.slice(0, first)}/${idPart.slice(first + 1)}`;
}

/** Start downloading a story's code ahead of time, so mounting it later never waits on the network. */
export function preloadStory(name: string) {
  publishedStoryLoaders[storyIdToPath(name)]?.().catch(() => {});
}

// DialKit loads on component pages only; gallery tiles and MDX previews never pull it in.
const StoryDials = React.lazy(() => import("@/components/playground/story-dials"));

/** "targetValue" and "target-value" read as "Target Value", as the props panel labels them. */
function propLabel(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Holds a row for each prop until the props panel loads, laid out the way the panel lays them.
 * Once the story is in, each row shows its prop's name and value, so the panel reads the same
 * before and after its editor code arrives.
 */
function PropsPlaceholder({
  count,
  args,
  argTypes,
  keys,
}: {
  count: number;
  args?: Record<string, unknown>;
  argTypes?: Record<string, ArgType>;
  keys?: string[];
}) {
  const rows = keys ?? Array.from({ length: count }, (_, row) => `row-${row}`);
  return (
    <div className="playground-props-placeholder" aria-hidden="true">
      {rows.map((key) => {
        if (!keys) return <span key={key} />;
        const value = args?.[key];
        const options = argTypes?.[key]?.options;
        let fill: number | undefined;
        if (!options && typeof value === "number") {
          const [min, max] = numberRange(value, argTypes?.[key]);
          fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
        }
        return (
          <span
            key={key}
            data-kind={options ? "select" : typeof value}
            data-filled={fill ? "" : undefined}
          >
            {fill !== undefined && (
              <span className="playground-props-fill" style={{ width: `${fill}%` }} />
            )}
            <span className="playground-props-label">{propLabel(key)}</span>
            {typeof value === "boolean" ? (
              <span className="playground-props-switch" data-on={value || undefined} />
            ) : typeof value === "string" || typeof value === "number" ? (
              <span className="playground-props-value">
                {options ? propLabel(String(value)) : String(value)}
              </span>
            ) : null}
          </span>
        );
      })}
    </div>
  );
}

let storyDialsRequested = false;
/** Starts the editor's code as soon as a pointer, touch or focus reaches the panel. */
function loadStoryDials() {
  engageNow();
  if (storyDialsRequested) return;
  storyDialsRequested = true;
  import("@/components/playground/story-dials").catch(() => {
    storyDialsRequested = false;
  });
}

/** Props panel rows for a story id, known before its code loads (see build-story-props.js). */
function storyPropCount(name: string) {
  const counts = storyPropCounts[storyIdToPath(name)];
  if (!counts) return 0;
  const [, storyName = "primary"] = name.split("--");
  return counts[storySlugToExportName(storyName)] ?? counts.Primary ?? 0;
}

// Props that shouldn't appear in the editor
const HIDDEN_PROPS = new Set(["children", "className", "style", "key", "ref"]);

// Exports that are not demos, skipped when collecting other demos
const INTERNAL_EXPORTS = new Set(["default", "__namedExportsOrder"]);

type ArgType = {
  table?: { disable?: boolean };
  control?: unknown;
  options?: string[];
};

function getEditableArgs(
  args: Record<string, unknown>,
  argTypes: Record<string, ArgType>,
  embedded = false,
) {
  return Object.entries(args).filter(([key]) => {
    if (HIDDEN_PROPS.has(key)) return false;
    if (argTypes[key]?.table?.disable) return false;
    // Allow args with options even if value type isn't primitive
    if (argTypes[key]?.options) return true;
    const val = args[key];
    return (
      typeof val === "boolean" ||
      typeof val === "number" ||
      typeof val === "string" ||
      (!embedded && Array.isArray(val))
    );
  });
}

function PropsEditor({
  args,
  initialArgs,
  argTypes,
  onChange,
  onReset,
  embedded = false,
}: {
  args: Record<string, unknown>;
  initialArgs: Record<string, unknown>;
  argTypes: Record<string, ArgType>;
  onChange: (key: string, value: unknown) => void;
  onReset: () => void;
  embedded?: boolean;
}) {
  const editableArgs = getEditableArgs(args, argTypes, embedded);

  if (editableArgs.length === 0) return null;

  const hasChanges = editableArgs.some(([key]) => args[key] !== initialArgs[key]);

  return (
    <div className={embedded ? "px-4 pb-3" : "border-t bg-muted/30 px-4 py-3"}>
      <div className="mb-2 flex items-center justify-between">
        {!embedded && (
          <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Props
          </div>
        )}
        {hasChanges && (
          <button
            type="button"
            onClick={onReset}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Reset
          </button>
        )}
      </div>
      <div className="grid gap-2 grid-cols-[auto_1fr]">
        {editableArgs.map(([key, value]) => (
          <Fragment key={key}>
            <label
              htmlFor={`prop-${key}`}
              className="min-w-[120px] flex items-center justify-end font-mono text-xs text-muted-foreground"
            >
              {key}
            </label>
            {argTypes[key]?.options ? (
              <select
                id={`prop-${key}`}
                value={String(value)}
                onChange={(e) => onChange(key, e.target.value)}
                className="h-7 rounded border bg-background px-2 font-mono text-xs"
              >
                {argTypes[key]?.options?.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            ) : typeof value === "boolean" ? (
              <button
                id={`prop-${key}`}
                type="button"
                aria-label={`Toggle ${key}`}
                aria-pressed={value}
                onClick={() => onChange(key, !value)}
                className={cn(
                  "h-5 w-9 rounded-full transition-colors",
                  value ? "bg-primary" : "bg-muted-foreground/30",
                )}
              >
                <div
                  className={cn(
                    "h-4 w-4 rounded-full bg-white shadow-sm transition-transform",
                    value ? "translate-x-4.5" : "translate-x-0.5",
                  )}
                />
              </button>
            ) : typeof value === "number" ? (
              <input
                id={`prop-${key}`}
                type="number"
                aria-label={key}
                value={value}
                onChange={(e) => onChange(key, Number(e.target.value))}
                className="h-7 w-24 rounded border bg-background px-2 font-mono text-xs"
              />
            ) : typeof value === "string" ? (
              <input
                id={`prop-${key}`}
                type="text"
                aria-label={key}
                value={String(value)}
                onChange={(e) => onChange(key, e.target.value)}
                className="h-7 flex-1 rounded border bg-background px-2 font-mono text-xs"
              />
            ) : Array.isArray(value) || typeof value === "object" ? (
              <span className="h-fit rounded border bg-muted p-2 font-mono text-xs overflow-auto">
                {JSON.stringify(value)}
              </span>
            ) : (
              <span>Unsupported value</span>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
}

interface OtherStory {
  name: string;
  render: (args: Record<string, unknown>) => React.ReactNode;
  args: Record<string, unknown>;
}

function StoryRender({
  render,
  args,
}: {
  render: (args: Record<string, unknown>) => React.ReactNode;
  args: Record<string, unknown>;
}) {
  return <>{render(args)}</>;
}

interface StoryData {
  render: ((args: Record<string, unknown>) => React.ReactNode) | null;
  Component: React.ComponentType<Record<string, unknown>> | null;
  initialArgs: Record<string, unknown>;
  argTypes: Record<string, ArgType>;
  otherStories: OtherStory[];
}

type StoryViewState = {
  storyData: StoryData | null;
  args: Record<string, unknown>;
  error: string | null;
};

type StoryViewAction =
  | { type: "loaded"; storyData: StoryData; args: Record<string, unknown> }
  | { type: "setArg"; key: string; value: unknown }
  | { type: "setArgs"; values: Record<string, unknown> }
  | { type: "error"; error: string };

function storyViewReducer(state: StoryViewState, action: StoryViewAction): StoryViewState {
  switch (action.type) {
    case "loaded":
      return { storyData: action.storyData, args: action.args, error: null };
    case "setArg":
      return state.storyData
        ? { ...state, args: { ...state.args, [action.key]: action.value } }
        : state;
    case "setArgs":
      return state.storyData ? { ...state, args: { ...state.args, ...action.values } } : state;
    case "error":
      return { storyData: null, args: {}, error: action.error };
    default:
      return state;
  }
}

function formatStoryName(exportName: string): string {
  return exportName.replace(/([A-Z])/g, " $1").trim();
}

/** Demo slug `with-icons` → export `WithIcons`. */
function storySlugToExportName(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

type StoryExport = {
  render?: (args: Record<string, unknown>) => React.ReactNode;
  args?: Record<string, unknown>;
  argTypes?: Record<string, ArgType>;
};

type StoryMeta = {
  component?: React.ComponentType<Record<string, unknown>>;
  args?: Record<string, unknown>;
  argTypes?: Record<string, ArgType>;
};

function loadStoryModule(
  mod: Record<string, unknown>,
  exportName: string,
  collectOtherStories = true,
): StoryData | string {
  const meta = mod.default as StoryMeta | undefined;
  const storyExport = (mod[exportName] ?? mod.Primary) as StoryExport | undefined;

  if (!storyExport) {
    return `Story "${exportName}" not found`;
  }

  const mergedArgs = { ...meta?.args, ...storyExport.args };
  const argTypes = { ...meta?.argTypes, ...storyExport.argTypes };

  const primaryKey = mod[exportName] ? exportName : "Primary";
  const otherStories: OtherStory[] = [];

  if (collectOtherStories) {
    for (const [key, value] of Object.entries(mod)) {
      if (INTERNAL_EXPORTS.has(key) || key === primaryKey) continue;
      const story = value as StoryExport;
      if (!story || typeof story !== "object") continue;

      const storyArgs = { ...meta?.args, ...story.args };
      const renderFn =
        story.render ??
        (meta?.component
          ? (args: Record<string, unknown>) => React.createElement(meta.component!, args)
          : null);

      if (renderFn) {
        otherStories.push({
          name: formatStoryName(key),
          render: renderFn,
          args: storyArgs,
        });
      }
    }
  }

  return {
    render: storyExport.render ?? null,
    Component: meta?.component ?? null,
    initialArgs: mergedArgs,
    argTypes,
    otherStories,
  };
}

export function StoryRenderer({
  name,
  showOtherStories = true,
  canvasOnly = false,
  layout,
}: {
  name: string;
  showOtherStories?: boolean | string;
  canvasOnly?: boolean;
  layout?: (parts: {
    preview: React.ReactNode;
    editor?: React.ReactNode;
    footerAction?: React.ReactNode;
    loading?: boolean;
  }) => React.ReactNode;
}) {
  const includeOtherStories = shouldShowOtherStories(showOtherStories);

  const [storyState, dispatchStory] = React.useReducer(storyViewReducer, {
    storyData: null,
    args: {},
    error: null,
  });
  const { storyData, args, error } = storyState;

  React.useEffect(() => {
    const path = storyIdToPath(name);
    const [, storyName = "primary"] = name.split("--");
    const exportName = storySlugToExportName(storyName);

    const load = publishedStoryLoaders[path];
    if (!load) {
      dispatchStory({ type: "error", error: "This example is part of the archived collection." });
      return;
    }
    load()
      .then((mod) => {
        const result = loadStoryModule(mod, exportName, includeOtherStories);
        if (typeof result === "string") {
          dispatchStory({ type: "error", error: result });
          return;
        }
        dispatchStory({ type: "loaded", storyData: result, args: result.initialArgs });
      })
      .catch((err) => {
        console.error(`Failed to load story ${path}:`, err);
        dispatchStory({ type: "error", error: `Failed to load: ${path}` });
      });
  }, [name, includeOtherStories]);

  const handleChange = React.useCallback((key: string, value: unknown) => {
    dispatchStory({ type: "setArg", key, value });
  }, []);

  const handleReset = React.useCallback(() => {
    if (storyData) {
      dispatchStory({ type: "loaded", storyData, args: storyData.initialArgs });
    }
  }, [storyData]);

  const interacted = useFirstInteraction();
  // Stage editing: DialKit streams values; the preview remounts once per finished change.
  const [revision, setRevision] = React.useState(0);
  const [resetSignal, setResetSignal] = React.useState(0);
  // DialKit normalizes some defaults (color names become hex), so "changed" compares against
  // the first values the panel reports rather than the story's raw args.
  const [dialBaseline, setDialBaseline] = React.useState<{
    story: string;
    values: Record<string, unknown>;
  }>();
  const handleDials = React.useCallback(
    (values: Record<string, unknown>) => {
      setDialBaseline((current) => (current?.story === name ? current : { story: name, values }));
      dispatchStory({ type: "setArgs", values });
    },
    [name],
  );
  const handleCommit = React.useCallback(() => setRevision((value) => value + 1), []);

  if (error) {
    if (layout)
      return layout({ preview: <span className="text-sm text-muted-foreground">{error}</span> });
    if (canvasOnly)
      return (
        <span data-demo-error="" className="text-sm text-muted-foreground">
          Open example to preview
        </span>
      );
    return (
      <div className="preview relative flex min-h-[200px] w-full max-w-full items-center justify-center overflow-x-auto overflow-y-hidden rounded-lg border">
        <div className="text-sm text-muted-foreground">{error}</div>
      </div>
    );
  }

  if (!storyData) {
    if (layout) {
      const count = storyPropCount(name);
      return layout({
        preview: (
          <span className="sr-only" role="status">
            Loading demo
          </span>
        ),
        loading: true,
        editor: count ? <PropsPlaceholder count={count} /> : undefined,
      });
    }
    if (canvasOnly) return null;
    return (
      <div className="preview relative flex min-h-[200px] w-full max-w-full items-center justify-center overflow-x-auto overflow-y-hidden rounded-lg border">
        <div className="flex items-center text-sm text-muted-foreground">
          <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
          Loading...
        </div>
      </div>
    );
  }

  const argsKey = JSON.stringify(args);

  const preview = storyData.render ? (
    <StoryRender render={storyData.render} args={args} />
  ) : storyData.Component ? (
    React.createElement(storyData.Component, args)
  ) : null;

  if (canvasOnly) return preview;

  if (layout) {
    const keys = getEditableArgs(storyData.initialArgs, storyData.argTypes, true).map(
      ([key]) => key,
    );
    const baseline = dialBaseline?.story === name ? dialBaseline.values : storyData.initialArgs;
    const changed = keys.some((key) => args[key] !== baseline[key]);
    const resetProps = () => {
      setResetSignal((value) => value + 1);
      handleReset();
      handleCommit();
    };
    return layout({
      preview: (
        <div key={revision} className="stage-story">
          <PreviewBoundary
            story={name}
            fallback={() => (
              <div className="stage-story-error" role="alert">
                <p>The demo can't show these props.</p>
                {changed && (
                  <button type="button" className="stage-reset" onClick={resetProps}>
                    Reset props
                  </button>
                )}
              </div>
            )}
          >
            {preview}
          </PreviewBoundary>
        </div>
      ),
      editor: keys.length ? (
        // The placeholder rows hold the panel's height until DialKit draws its own. Pointing at the
        // panel loads the editor at once instead of after the page's quiet stretch.
        // biome-ignore lint/a11y/noStaticElementInteractions: a load hint, not an interaction.
        <div
          className="playground-props"
          onPointerEnter={loadStoryDials}
          onTouchStart={loadStoryDials}
          onFocus={loadStoryDials}
        >
          <PropsPlaceholder
            count={keys.length}
            args={storyData.initialArgs}
            argTypes={storyData.argTypes}
            keys={keys}
          />
          {/* The editor's code waits for the first interaction; the rows hold its place. */}
          {interacted && (
            // If the editor fails to load or render, the rows above stay and the page lives on.
            <PreviewBoundary story={name}>
              <React.Suspense fallback={null}>
                <StoryDials
                  id={name}
                  title="Props"
                  args={storyData.initialArgs}
                  argTypes={storyData.argTypes}
                  keys={keys}
                  resetSignal={resetSignal}
                  onChange={handleDials}
                  onCommit={handleCommit}
                />
              </React.Suspense>
            </PreviewBoundary>
          )}
        </div>
      ) : undefined,
      footerAction: changed ? (
        <button type="button" className="stage-reset" onClick={resetProps}>
          Reset
        </button>
      ) : undefined,
    });
  }

  return (
    <>
      <div
        key={argsKey}
        className="preview relative flex min-h-[200px] w-full max-w-full items-center justify-center overflow-x-auto overflow-y-hidden rounded-lg border bg-dot-pattern p-4 has-[.full-content]:overflow-auto has-[.full-content]:p-0 has-[role=tablist]:overflow-visible has-[role=tablist]:p-2"
      >
        {preview}
      </div>
      <PropsEditor
        args={args}
        initialArgs={storyData.initialArgs}
        argTypes={storyData.argTypes}
        onChange={handleChange}
        onReset={handleReset}
      />
      {includeOtherStories && storyData.otherStories.length > 0 && (
        <div className="mt-6 space-y-4">
          <div className="text-sm font-medium text-muted-foreground">Other examples</div>
          {storyData.otherStories.map((story) => (
            <div key={story.name}>
              <div className="mb-2 font-mono text-xs text-muted-foreground">{story.name}</div>
              <div className="preview relative flex min-h-[150px] w-full max-w-full items-center justify-center overflow-x-auto overflow-y-hidden rounded-lg border bg-dot-pattern p-4 has-[.full-content]:overflow-auto has-[.full-content]:p-0 has-[role=tablist]:overflow-visible has-[role=tablist]:p-2">
                <StoryRender render={story.render} args={story.args} />
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

export function ComponentPreview({
  name,
  showOtherStories = true,
  className,
  ...props
}: ComponentPreviewProps) {
  return (
    <div className={cn("group relative my-4", className)} {...props}>
      <React.Suspense
        fallback={
          <div className="preview relative flex min-h-[200px] w-full max-w-full items-center justify-center py-4 overflow-x-auto overflow-y-hidden rounded-lg border">
            <div className="flex items-center text-sm text-muted-foreground">
              <Icons.spinner className="mr-2 h-4 w-4 animate-spin" />
              Loading...
            </div>
          </div>
        }
      >
        <StoryRenderer name={name} showOtherStories={showOtherStories} />
      </React.Suspense>
    </div>
  );
}

/** Primary story only — use in MDX/blog; avoids RSC dropping `showOtherStories={false}`. */
export function SingleComponentPreview({
  name,
  className,
  ...props
}: Omit<ComponentPreviewProps, "showOtherStories">) {
  return (
    <ComponentPreview
      name={name}
      showOtherStories={false}
      className={cn("my-0 [&_.preview]:!mb-0", className)}
      {...props}
    />
  );
}
