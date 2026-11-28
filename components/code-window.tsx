"use client";

import { type ReactNode, useState } from "react";

/** Files longer than this open folded, so a page of steps does not become a wall of source. */
const FOLD_AFTER = 24;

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
  const slash = label.lastIndexOf("/");

  return (
    <div
      className="code-window"
      data-language={language}
      data-folded={foldable && !open ? "" : undefined}
    >
      <div className="code-window-bar">
        <span className="code-window-label" title={slash > 0 ? label : undefined}>
          {slash > 0 ? (
            <>
              <span className="code-window-dir">{label.slice(0, slash + 1)}</span>
              <span className="code-window-file">{label.slice(slash + 1)}</span>
            </>
          ) : (
            label
          )}
        </span>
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
