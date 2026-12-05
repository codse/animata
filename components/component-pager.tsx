"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { LibraryLink as Link } from "@/components/library-transitions";

type PagerItem = { title: string; href: string };

// Proximity scale: base + intensity * (1 - distance / limit)^2, measured in pixels from the pointer
// so it flows between lines. Each line follows its target through its own spring.
const LINE = { intensity: 1.7, limit: 48, rest: 1, current: 1.8 };
const SPRING = { stiffness: 600, damping: 45 };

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
  pointerX,
  onHover,
}: {
  item: PagerItem;
  current: boolean;
  pointerX: MotionValue<number>;
  onHover: (element: HTMLElement) => void;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduceMotion = useReducedMotion();
  const rest = current ? LINE.current : LINE.rest;
  const scaleY = useSpring(rest, SPRING);

  useEffect(() => {
    const update = (x: number) => {
      const element = ref.current;
      let target = rest;
      if (element && Number.isFinite(x)) {
        const bounds = element.getBoundingClientRect();
        const distance = Math.abs(x - (bounds.left + bounds.width / 2));
        if (distance < LINE.limit) {
          const near = 1 - distance / LINE.limit;
          target = Math.max(rest, LINE.rest + LINE.intensity * near * near);
        }
      }
      if (reduceMotion) scaleY.jump(target);
      else scaleY.set(target);
    };
    update(pointerX.get());
    return pointerX.on("change", update);
  }, [pointerX, rest, reduceMotion, scaleY]);

  return (
    <Link
      ref={ref}
      href={item.href}
      tabIndex={-1}
      className="pager-line"
      data-current={current || undefined}
      onPointerEnter={(event) => onHover(event.currentTarget)}
    >
      <motion.span style={{ scaleY }} />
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
  const pointerX = useMotionValue(Number.NEGATIVE_INFINITY);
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
          onPointerMove={(event) => pointerX.set(event.clientX)}
          onPointerLeave={() => {
            pointerX.set(Number.NEGATIVE_INFINITY);
            setHint(undefined);
          }}
        >
          {items.map((item) => (
            <ScrubberLine
              key={item.href}
              item={item}
              current={item.href === currentHref}
              pointerX={pointerX}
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
