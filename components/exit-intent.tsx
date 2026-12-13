"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Star, X } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CategoryGlyph } from "@/animata/skeleton/category-glyphs";
import { useLibraryItems } from "@/components/component-chrome";
import { GitHubStarLink } from "@/components/github-star-link";
import { LibraryLink as Link } from "@/components/library-transitions";
import { siteConfig } from "@/config/site";
import { useGitHubStars } from "@/hooks/use-github-stars";

const VARIANTS = ["slots", "stars", "bookmark", "reel"] as const;
type Variant = (typeof VARIANTS)[number];
/** The cards that ask for a GitHub star only show when the site has a public repository. */
const STAR_VARIANTS: readonly Variant[] = ["stars", "reel"];
const ACTIVE_VARIANTS = siteConfig.repo
  ? VARIANTS
  : VARIANTS.filter((variant) => !STAR_VARIANTS.includes(variant));

const SHOWN_KEY = "animata-exit-intent";
/** Seconds on the site before leaving counts as leaving. */
const ARM_AFTER_MS = 15_000;
/** How far back the pointer's path is read when it crosses the top edge. */
const PATH_WINDOW_MS = 150;
/** A pointer heading for the tabs travels at least this far up in that window... */
const MIN_RISE_PX = 40;
/** ...at this speed or faster (px/ms). Slipping off the header is much slower. */
const MIN_SPEED = 0.5;
/** A pointer that comes back within this long only overshot the page's top edge. */
const GRACE_MS = 250;

type Sample = { t: number; y: number };

/**
 * Reads the pointer's last moves as it leaves through the top edge: a quick, deliberate climb
 * means the tabs or the close button; a slow drift off the header does not.
 */
function isHeadingOut(samples: readonly Sample[], exitY: number, now: number) {
  const recent = samples.find((sample) => now - sample.t <= PATH_WINDOW_MS) ?? samples.at(-1);
  if (!recent) return false;
  const rise = recent.y - exitY;
  const elapsed = Math.max(now - recent.t, 16);
  return rise >= MIN_RISE_PX && rise / elapsed >= MIN_SPEED;
}

/**
 * A parting card, shown once a session when a desktop pointer heads for the browser's tabs. It
 * never asks for anything: it offers one more component, a star, or a bookmark.
 */
export function ExitIntent() {
  const [variant, setVariant] = useState<Variant | null>(null);

  useEffect(() => {
    // A preview hook for development: ?exit-intent=slots opens that card at once.
    if (process.env.NODE_ENV !== "production") {
      const forced = new URLSearchParams(window.location.search).get("exit-intent");
      if (forced && (ACTIVE_VARIANTS as readonly string[]).includes(forced)) {
        setVariant(forced as Variant);
        return;
      }
    }
    try {
      if (sessionStorage.getItem(SHOWN_KEY)) return;
    } catch {
      // Storage is blocked: skip the card rather than risk the layout.
      return;
    }
    const root = document.documentElement;
    const desktop = window.matchMedia("(min-width: 768px) and (pointer: fine)");
    let armed = false;
    let pending: number | undefined;
    let samples: Sample[] = [];
    const arm = window.setTimeout(() => {
      armed = true;
    }, ARM_AFTER_MS);
    const move = (event: PointerEvent) => {
      // Only the mouse heads for the tabs; touch and pen moves would muddle its path.
      if (event.pointerType !== "mouse") return;
      const now = performance.now();
      samples.push({ t: now, y: event.clientY });
      // Keep one sample older than the window, so a single long jump still has a start.
      const start = samples.findIndex((sample) => now - sample.t <= PATH_WINDOW_MS);
      if (start > 1) samples = samples.slice(start - 1);
    };
    const show = () => {
      pending = undefined;
      // Never stack over another dialog or menu the visitor has open.
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;
      try {
        sessionStorage.setItem(SHOWN_KEY, "1");
      } catch {}
      stop();
      setVariant(ACTIVE_VARIANTS[Math.floor(Math.random() * ACTIVE_VARIANTS.length)]);
    };
    const leave = (event: MouseEvent) => {
      if (!armed || !desktop.matches || event.clientY > 0) return;
      if (!isHeadingOut(samples, event.clientY, performance.now())) return;
      window.clearTimeout(pending);
      pending = window.setTimeout(show, GRACE_MS);
    };
    // Back on the page before the grace ran out: it was an overshoot, not a goodbye.
    const enter = () => {
      window.clearTimeout(pending);
      pending = undefined;
    };
    const stop = () => {
      window.removeEventListener("pointermove", move);
      root.removeEventListener("mouseleave", leave);
      root.removeEventListener("mouseenter", enter);
    };
    window.addEventListener("pointermove", move, { passive: true });
    root.addEventListener("mouseleave", leave);
    root.addEventListener("mouseenter", enter);
    return () => {
      window.clearTimeout(arm);
      window.clearTimeout(pending);
      stop();
    };
  }, []);

  const close = useCallback(() => setVariant(null), []);
  const contentRef = useRef<HTMLDivElement>(null);

  return (
    <Dialog.Root open={variant !== null} onOpenChange={(open) => !open && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="exit-intent-scrim" />
        <Dialog.Content
          ref={contentRef}
          className="exit-intent"
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            // Start on the card's main action, not on the close button.
            const card = contentRef.current;
            const target =
              card?.querySelector<HTMLElement>(".exit-intent-primary") ??
              card?.querySelector<HTMLElement>(".exit-intent-secondary");
            if (!target) return;
            event.preventDefault();
            target.focus({ preventScroll: true, focusVisible: false } as FocusOptions);
          }}
        >
          {variant === "slots" && <SlotsCard onDone={close} />}
          {variant === "stars" && <StarsCard onDone={close} />}
          {variant === "bookmark" && <BookmarkCard onDone={close} />}
          {variant === "reel" && <ReelCard onDone={close} />}
          <Dialog.Close className="exit-intent-close" aria-label="Close">
            <X size={14} strokeWidth={2.25} aria-hidden="true" />
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function StarButton({
  source,
  onDone,
  children,
}: {
  source: string;
  onDone: () => void;
  children: ReactNode;
}) {
  // The star opens GitHub in a new tab, so the card closes behind it.
  return (
    <GitHubStarLink source={source} className="exit-intent-primary" onClick={onDone}>
      {children}
    </GitHubStarLink>
  );
}

/* Slot machine: a reel of component names spins and stops on one. */

const REEL_LENGTH = 14;

/** The free library: the cards promise free components, so Pro ones stay out. */
function useFreeItems() {
  const items = useLibraryItems();
  return useMemo(() => items.filter((item) => !item.pro), [items]);
}
const ROW = 44;

function SlotsCard({ onDone }: { onDone: () => void }) {
  const items = useFreeItems();
  // Each spin builds a fresh reel that ends on its pick; the reel's last row is the result.
  const build = () =>
    Array.from(
      { length: REEL_LENGTH },
      () => items[Math.floor(Math.random() * items.length)],
    ).filter(Boolean);
  const [reel, setReel] = useState(build);
  const [spin, setSpin] = useState(0);
  const pick = reel.at(-1);
  if (!pick) return null;
  return (
    <div className="exit-intent-body exit-intent-centered">
      <Dialog.Title className="exit-intent-display">One more before you go?</Dialog.Title>
      <div className="exit-slots" aria-live="polite">
        <span className="exit-slots-window" aria-hidden="true" />
        <div
          key={spin}
          className="exit-slots-reel"
          style={{ "--reel-end": `${-(reel.length - 1) * ROW}px` } as React.CSSProperties}
          aria-hidden="true"
        >
          {reel.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: The reel can repeat a component, so position is its identity.
            <div key={index} className="exit-slots-row">
              {item.title}
            </div>
          ))}
        </div>
        <span className="sr-only">{`${pick.title}, in ${pick.categoryTitle}`}</span>
      </div>
      <p className="exit-intent-meta">{`From ${items.length} components`}</p>
      <div className="exit-intent-actions">
        <button
          type="button"
          className="exit-intent-secondary"
          onClick={() => {
            setReel(build());
            setSpin((value) => value + 1);
          }}
        >
          Spin again
        </button>
        <Link
          href={pick.href}
          className="exit-intent-primary"
          aria-label={`Open ${pick.title}`}
          onClick={onDone}
        >
          Open it
        </Link>
      </div>
    </div>
  );
}

/* Star counter: the count ticks up by one as the pointer reaches the button. */

function StarsCard({ onDone }: { onDone: () => void }) {
  const stars = useGitHubStars();
  const next = (stars + 1).toLocaleString("en-US");
  const now = stars.toLocaleString("en-US");
  // Shared digits stay put; only the ones that change roll.
  const shared = [...now].findIndex((digit, index) => digit !== next[index]);
  return (
    <div className="exit-intent-body exit-intent-centered exit-stars">
      <span className="exit-stars-icon" aria-hidden="true">
        <span className="exit-stars-burst" />
        <Star size={44} strokeWidth={1.6} />
      </span>
      <p className="exit-stars-count" aria-hidden="true">
        {now.slice(0, shared)}
        <span className="exit-stars-roll">
          <span>
            <span>{now.slice(shared)}</span>
            <span className="exit-stars-next">{next.slice(shared)}</span>
          </span>
        </span>
      </p>
      <Dialog.Title className="exit-intent-title">
        <span className="sr-only">{`${now} people starred Animata. `}</span>
        Make it one more
      </Dialog.Title>
      <p className="exit-intent-text">A star helps other developers find Animata.</p>
      <div className="exit-intent-actions exit-intent-actions-single">
        <StarButton source="exit_intent_stars" onDone={onDone}>
          Star on GitHub
        </StarButton>
      </div>
    </div>
  );
}

/* Bookmark: the shortcut's keys press, and pressing them for real closes the card. */

function BookmarkCard({ onDone }: { onDone: () => void }) {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    setMac(/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent));
    const down = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "d" && (event.metaKey || event.ctrlKey)) onDone();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [onDone]);
  const modifier = mac ? "⌘" : "Ctrl";
  return (
    <div className="exit-intent-body exit-intent-centered">
      <div className="exit-bookmark-keys" aria-hidden="true">
        <kbd className={mac ? undefined : "exit-bookmark-wide"}>{modifier}</kbd>
        <kbd>D</kbd>
      </div>
      <Dialog.Title className="exit-intent-display">Keep Animata one key away</Dialog.Title>
      <p className="exit-intent-text">{`Press ${mac ? "⌘D" : "Ctrl+D"} to bookmark this page.`}</p>
      <div className="exit-intent-actions exit-intent-actions-single">
        <button type="button" className="exit-intent-secondary" onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}

/* Reel: the library's categories scroll past, and the card asks for a star. */

function ReelCard({ onDone }: { onDone: () => void }) {
  const items = useFreeItems();
  const categories = useMemo(() => {
    const seen = new Map<string, string>();
    for (const item of items)
      if (!seen.has(item.category)) seen.set(item.category, item.categoryTitle);
    return [...seen];
  }, [items]);
  return (
    <>
      <div className="exit-reel" aria-hidden="true">
        <div className="exit-reel-track">
          {[...categories, ...categories].map(([slug, title], index) => (
            <div
              key={`${slug}-${index > categories.length - 1 ? "b" : "a"}`}
              className="exit-reel-tile"
            >
              <svg viewBox="0 0 64 64" className="exit-reel-glyph" aria-hidden="true">
                <CategoryGlyph variant={slug} />
              </svg>
              <span>{title}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="exit-intent-body exit-reel-footer">
        <div>
          <Dialog.Title className="exit-intent-title">{`${items.length} components, all free`}</Dialog.Title>
          <p className="exit-intent-text">Star the repo to follow new releases.</p>
        </div>
        <StarButton source="exit_intent_reel" onDone={onDone}>
          Star
        </StarButton>
      </div>
    </>
  );
}
