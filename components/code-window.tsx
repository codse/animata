"use client";

import { Children, type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

/** Files longer than this open folded, so a page of steps does not become a wall of source. */
const FOLD_AFTER = 24;

function split(path: string) {
  const slash = path.lastIndexOf("/");
  return { dir: path.slice(0, slash + 1), name: path.slice(slash + 1) };
}

/** A tab names its file only; the full path shows under the tabs and in the tab's tooltip. */
function FileName({ path, full = false }: { path: string; full?: boolean }) {
  const { dir, name } = split(path);
  return (
    <>
      <span className="code-tab-dot" data-ext={name.split(".").pop()} aria-hidden />
      <span className="code-window-file">
        {full && dir && <span className="code-window-dir">{dir}</span>}
        {name}
      </span>
    </>
  );
}

export function CodeWindow({
  label,
  language,
  lines,
  copy,
  children,
}: {
  label: string;
  language?: string;
  lines: number;
  copy?: ReactNode;
  children: ReactNode;
}) {
  const foldable = lines > FOLD_AFTER;
  const [open, setOpen] = useState(false);
  const file = label.includes("/");

  return (
    <div
      className="code-window"
      data-language={language}
      data-folded={foldable && !open ? "" : undefined}
    >
      <div className="code-window-bar">
        {file ? (
          <span className="code-tab" data-active="" title={label}>
            <FileName path={label} full />
          </span>
        ) : (
          <span className="code-window-label">{label}</span>
        )}
        {copy}
      </div>
      {children}
      {foldable && (
        <button
          type="button"
          className="code-window-fold"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Show less" : `Show all ${lines} lines`}
        </button>
      )}
    </div>
  );
}

/** Files that belong together, one tab each, in a single window. */
export function CodeTabs({ files, children }: { files: string; children: ReactNode }) {
  const paths = JSON.parse(files) as string[];
  const panels = Children.toArray(children);
  const [active, setActive] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + paths.length) % paths.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="code-tabs">
      <div className="code-tabbar" role="tablist" aria-label="Files" onKeyDown={onKeyDown}>
        {paths.map((path, index) => (
          <button
            key={path}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={index === active}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={index === active ? 0 : -1}
            className="code-tab"
            data-active={index === active ? "" : undefined}
            title={path}
            onClick={() => setActive(index)}
          >
            <FileName path={path} />
          </button>
        ))}
      </div>
      <div className="code-tabs-path" aria-hidden>
        {paths[active]}
      </div>
      {panels.map((panel, index) => (
        <div
          key={paths[index] ?? index}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== active}
        >
          {panel}
        </div>
      ))}
    </div>
  );
}
