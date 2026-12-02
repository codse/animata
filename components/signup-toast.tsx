"use client";

import { Check, Loader2, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";

import { Icons } from "@/components/icons";
import useNewsletterSubscription from "@/hooks/use-newsletter-subscription";
import { isSubscribed } from "@/lib/visitor";

/** Seconds of the page in view before the card offers email updates. */
const DELAY_SECONDS = 90;
/** After "Not now", the card stays away this long. */
const SNOOZE_MS = 30 * 24 * 60 * 60 * 1000;
const STORAGE_KEY = "animata-signup-toast";
const ELAPSED_KEY = "animata-signup-toast-elapsed";
/** The exit keyframes in styles/library.css. */
const EXIT = "signup-toast-out";

/** Subscribed from any form, or dismissed within the snooze window. */
function isSettled() {
  if (isSubscribed()) return true;
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    const dismissedAt = Number(value);
    return Number.isFinite(dismissedAt) && Date.now() - dismissedAt < SNOOZE_MS;
  } catch {
    return true;
  }
}

function remember(value: string) {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {}
}

/**
 * A card in the corner that offers email updates once the visitor has spent a while on the site.
 * It never blocks the page or takes focus, and it counts only time the tab is in view, carried
 * across page loads in the same session.
 */
export function SignupToast() {
  const [open, setOpen] = useState(false);
  // Set while the card plays its exit, so it leaves the way it came in before it unmounts.
  const [closing, setClosing] = useState(false);

  useEffect(() => {
    if (isSettled()) return;
    let elapsed = 0;
    try {
      elapsed = Number(sessionStorage.getItem(ELAPSED_KEY)) || 0;
    } catch {}
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      elapsed += 1;
      try {
        sessionStorage.setItem(ELAPSED_KEY, String(elapsed));
      } catch {}
      if (elapsed >= DELAY_SECONDS) {
        window.clearInterval(timer);
        if (!isSettled()) setOpen(true);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const close = () => {
    if (closing) return;
    // Without motion there is no exit to wait for.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(false);
      return;
    }
    setClosing(true);
  };

  if (!open) return null;
  return (
    <SignupCard
      closing={closing}
      onDismiss={() => {
        remember(String(Date.now()));
        close();
      }}
      onClose={close}
      onExited={() => {
        setOpen(false);
        setClosing(false);
      }}
    />
  );
}

function SignupCard({
  closing,
  onDismiss,
  onClose,
  onExited,
}: {
  closing: boolean;
  onDismiss: () => void;
  onClose: () => void;
  onExited: () => void;
}) {
  const { isLoading, error, success, addSubscriber, setEmail, email } =
    useNewsletterSubscription("signup_toast");

  const cardRef = useRef<HTMLElement>(null);
  const isExit = (event: AnimationEvent) =>
    closing && event.target === cardRef.current && event.animationName === EXIT;

  // A cancelled exit ends the card too, as when reduced motion turns on mid-exit. React has no
  // prop for animationcancel. Only the exit counts: closing during the entrance cancels that one.
  useEffect(() => {
    const card = cardRef.current;
    if (!closing || !card) return;
    const cancel = (event: AnimationEvent) => {
      if (isExit(event)) onExited();
    };
    card.addEventListener("animationcancel", cancel);
    return () => card.removeEventListener("animationcancel", cancel);
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    addSubscriber();
  };

  return (
    // Escape inside the card dismisses it, as a toast's close does.
    <section
      aria-label="Email updates"
      className="signup-toast"
      data-state={closing ? "closed" : "open"}
      inert={closing}
      ref={cardRef}
      onAnimationEnd={(event) => {
        if (isExit(event.nativeEvent)) onExited();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") (success ? onClose : onDismiss)();
      }}
    >
      {success ? (
        <div className="signup-toast-row" role="status">
          <span className="signup-toast-mark signup-toast-done" aria-hidden="true">
            <Check size={20} strokeWidth={2.5} />
          </span>
          <div className="signup-toast-copy">
            <h2>You're subscribed</h2>
            <p>The next component will be in your inbox.</p>
          </div>
          <button type="button" className="signup-toast-close" aria-label="Close" onClick={onClose}>
            <X size={14} strokeWidth={2.25} aria-hidden="true" />
          </button>
        </div>
      ) : (
        <>
          <div className="signup-toast-row">
            <span className="signup-toast-mark" aria-hidden="true">
              <Icons.logo className="signup-toast-logo" />
            </span>
            <div className="signup-toast-copy">
              <h2>Get new components by email</h2>
              <p>One email when something ships. Unsubscribe anytime.</p>
            </div>
            {/* Desktop closes from the corner; phones get Not now beside Subscribe instead. */}
            <button
              type="button"
              className="signup-toast-close signup-toast-dismiss"
              aria-label="Close"
              onClick={onDismiss}
            >
              <X size={14} strokeWidth={2.25} aria-hidden="true" />
            </button>
          </div>
          <form className="signup-toast-form" onSubmit={submit} noValidate>
            <label htmlFor="signup-toast-email" className="sr-only">
              Email address
            </label>
            <input
              id="signup-toast-email"
              type="email"
              placeholder="Email address"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "signup-toast-error" : undefined}
            />
            <button type="submit" className="signup-toast-submit" disabled={isLoading}>
              {isLoading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
              {isLoading ? <span className="sr-only">Subscribing</span> : "Subscribe"}
            </button>
            <button type="button" className="signup-toast-later" onClick={onDismiss}>
              Not now
            </button>
          </form>
          {error ? (
            <p id="signup-toast-error" className="signup-toast-error" role="alert">
              {error}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
