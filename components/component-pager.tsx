"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LibraryLink as Link } from "@/components/library-transitions";

type PagerItem = { title: string; href: string };

// Proximity scale: base + intensity * (1 - distance / limit)^2, measured in pixels from the pointer
// so it flows between lines. Each line eases to its target through a short CSS transition.
const LINE = { intensity: 1.7, limit: 48, rest: 1, current: 1.8 };

/** Sets every line's height from the pointer's x position; NaN puts them back at rest. */
function scaleLines(container: HTMLElement, x: number) {
  for (const line of container.querySelectorAll<HTMLElement>(".pager-line")) {
    if (!Number.isFinite(x)) {
      line.style.removeProperty("--line-scale");
      continue;
    }
    const rest = line.dataset.current === undefined ? LINE.rest : LINE.current;
    const bounds = line.getBoundingClientRect();
    const distance = Math.abs(x - (bounds.left + bounds.width / 2));
    const near = Math.max(0, 1 - distance / LINE.limit);
    const target = Math.max(rest, LINE.rest + LINE.intensity * near * near);
    line.style.setProperty("--line-scale", String(target));
  }
}

/** Typing, an editor, or a live demo keeps its keys: [ and ] page only from the page itself. */
function ownsKeys(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(
      target.closest(
        "input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='textbox'], .component-stage, .cm-editor, .monaco-editor",
      ),
    )
  );
}

/** [ and ] by the key they print, and by position for layouts that print something else there. */
function pagerKey(event: KeyboardEvent) {
  if (event.key === "[" || (event.key.length !== 1 && event.code === "BracketLeft")) return -1;
  if (event.key === "]" || (event.key.length !== 1 && event.code === "BracketRight")) return 1;
  return 0;
}

function ScrubberLine({
  item,
  current,
  onHover,
}: {
  item: PagerItem;
  current: boolean;
  onHover: (element: HTMLElement) => void;
}) {
  return (
    <Link
      href={item.href}
      tabIndex={-1}
      className="pager-line"
      data-current={current || undefined}
      onPointerEnter={(event) => onHover(event.currentTarget)}
    >
      <span />
    </Link>
  );
}

/**
 * Footer pager for component pages: Back and Next stay on screen while the page scrolls, and a
 * scrubber shows every component in the category. [ and ] page between components.
 */
export function ComponentPager({
  previous,
  next,
  items,
  currentHref,
}: {
  previous?: PagerItem;
  next?: PagerItem;
  items: PagerItem[];
  currentHref: string;
}) {
  const previousRef = useRef<HTMLAnchorElement>(null);
  const nextRef = useRef<HTMLAnchorElement>(null);
  const [hint, setHint] = useState<{ title: string; left: number }>();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;
      const step = pagerKey(event);
      if (!step) return;
      if (ownsKeys(event.target) || document.querySelector("[role='dialog']")) return;
      const link = step < 0 ? previousRef.current : nextRef.current;
      if (!link) return;
      event.preventDefault();
      link.click();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <nav className="component-pager" aria-label="Component pager">
      {previous ? (
        <Link
          ref={previousRef}
          href={previous.href}
          className="pager-step"
          aria-label={`Previous: ${previous.title}`}
          aria-keyshortcuts="["
        >
          <span className="pager-arrow" aria-hidden="true">
            <ArrowLeft size={18} />
          </span>
          <span className="pager-label">
            <small>
              Previous <kbd className="pager-key">[</kbd>
            </small>
            <span>{previous.title}</span>
          </span>
        </Link>
      ) : (
        <span className="pager-step" data-empty aria-hidden="true" />
      )}

      {/* Pointer shortcut only: keyboard users page with [ and ], and the sidebar lists every component. */}
      <div className="pager-scrubber" aria-hidden="true">
        {hint && (
          <span className="pager-hint" style={{ left: hint.left }}>
            {hint.title}
          </span>
        )}
        <div
          className="pager-lines"
          onPointerMove={(event) => scaleLines(event.currentTarget, event.clientX)}
          onPointerLeave={(event) => {
            scaleLines(event.currentTarget, Number.NaN);
            setHint(undefined);
          }}
        >
          {items.map((item) => (
            <ScrubberLine
              key={item.href}
              item={item}
              current={item.href === currentHref}
              onHover={(element) =>
                setHint({ title: item.title, left: element.offsetLeft + element.offsetWidth / 2 })
              }
            />
          ))}
        </div>
      </div>

      {next ? (
        <Link
          ref={nextRef}
          href={next.href}
          className="pager-step"
          data-direction="next"
          aria-label={`Next: ${next.title}`}
          aria-keyshortcuts="]"
        >
          <span className="pager-arrow" aria-hidden="true">
            <ArrowRight size={18} />
          </span>
          <span className="pager-label">
            <small>
              <kbd className="pager-key">]</kbd> Next
            </small>
            <span>{next.title}</span>
          </span>
        </Link>
      ) : (
        <span className="pager-step" data-empty aria-hidden="true" />
      )}
    </nav>
  );
}
