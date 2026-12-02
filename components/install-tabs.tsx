"use client";

import {
  Children,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

const LABELS = ["CLI", "Manual"];

/** One way to install at a time: the CLI command, or the manual steps. */
export function InstallTabs({ children }: { children: ReactNode }) {
  const panels = Children.toArray(children);
  const [active, setActive] = useState(0);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  // Each tab keeps the anchor its heading had (#cli, #manual), so contents links still land here
  // and open the right tab.
  useEffect(() => {
    const open = () => {
      const index = LABELS.findIndex((label) => `#${label.toLowerCase()}` === window.location.hash);
      if (index >= 0) setActive(index);
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);

  // A tab picked by hand takes over the address's #cli or #manual, so a later link to the other
  // one still changes the address and opens it.
  const select = (index: number) => {
    setActive(index);
    const hashes = LABELS.map((label) => `#${label.toLowerCase()}`);
    if (hashes.includes(window.location.hash)) history.replaceState(null, "", hashes[index]);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = (active + step + LABELS.length) % LABELS.length;
    select(next);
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
            id={label.toLowerCase()}
            aria-selected={index === active}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={index === active ? 0 : -1}
            className="install-tab"
            onClick={() => select(index)}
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
          aria-labelledby={LABELS[index].toLowerCase()}
          hidden={index !== active}
          className="install-panel"
        >
          {panel}
        </div>
      ))}
    </div>
  );
}
