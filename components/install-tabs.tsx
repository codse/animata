"use client";

import { Children, type KeyboardEvent, type ReactNode, useId, useRef, useState } from "react";

const LABELS = ["CLI", "Manual"];

/** One way to install at a time: the CLI command, or the manual steps. */
export function InstallTabs({ children }: { children: ReactNode }) {
  const panels = Children.toArray(children);
  const [active, setActive] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + LABELS.length) % LABELS.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div className="install-tabs">
      <div
        className="install-tabbar"
        role="tablist"
        aria-label="How to install"
        onKeyDown={onKeyDown}
      >
        {LABELS.map((label, index) => (
          <button
            key={label}
            ref={(node) => {
              tabs.current[index] = node;
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            aria-selected={index === active}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={index === active ? 0 : -1}
            className="install-tab"
            onClick={() => setActive(index)}
          >
            {label}
          </button>
        ))}
      </div>
      {panels.slice(0, LABELS.length).map((panel, index) => (
        <div
          key={LABELS[index]}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          hidden={index !== active}
          className="install-panel"
        >
          {panel}
        </div>
      ))}
    </div>
  );
}
