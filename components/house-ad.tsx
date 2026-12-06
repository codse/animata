"use client";

import { Loader2 } from "lucide-react";
import { type FormEvent, useId, useState } from "react";

import { GitHubStarLink } from "@/components/github-star-link";
import { siteConfig } from "@/config/site";
import { useGitHubStars } from "@/hooks/use-github-stars";
import useNewsletterSubscription from "@/hooks/use-newsletter-subscription";
import { isSubscribed, useSubscribed } from "@/lib/visitor";

function StarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95z" />
    </svg>
  );
}

function StarAd({ source }: { source: string }) {
  const stars = useGitHubStars().toLocaleString("en-US");
  return (
    <div className="house-ad" data-variant="star">
      <p className="house-ad-kicker">Open source, MIT</p>
      <div className="house-ad-copy">
        <p className="house-ad-title">Animata is free and open source.</p>
        <p className="house-ad-body">
          A star helps more people find it, and you'll see each release as it ships.
        </p>
      </div>
      <GitHubStarLink source={source} showIcon={false} className="house-ad-star-button">
        <span className="house-ad-star-label">
          <StarIcon className="house-ad-star-icon" />
          Star on GitHub
        </span>
        <span className="house-ad-star-count">{stars}</span>
      </GitHubStarLink>
    </div>
  );
}

function EmailAd({
  source,
  onAnswered,
  subscribed = false,
}: {
  source: string;
  onAnswered: () => void;
  /** The visitor already subscribed elsewhere, so the card confirms it instead of asking again. */
  subscribed?: boolean;
}) {
  // The card hears the answer in the same update that marks the visitor subscribed, so it keeps
  // this form on screen to show it instead of swapping to the star card.
  const { isLoading, error, success, addSubscriber, setEmail, email } = useNewsletterSubscription(
    source,
    onAnswered,
  );
  const inputId = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    addSubscriber();
  };
  return (
    <div className="house-ad" data-variant="email">
      <p className="house-ad-kicker">Release email</p>
      <div className="house-ad-copy">
        <p className="house-ad-title">Get the next components first.</p>
        <p className="house-ad-body">One short email when a release ships. Nothing else.</p>
      </div>
      {success || subscribed ? (
        <p className="house-ad-done" aria-live="polite">
          You're in. The next release comes to your inbox.
        </p>
      ) : (
        <form className="house-ad-form" onSubmit={submit} noValidate>
          <label htmlFor={inputId} className="sr-only">
            Email address
          </label>
          <input
            id={inputId}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
          />
          <button type="submit" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="size-3.5 animate-spin" aria-label="Subscribing" />
            ) : (
              "Subscribe"
            )}
          </button>
          {error ? (
            <p id={`${inputId}-error`} className="house-ad-error" aria-live="polite">
              {error}
            </p>
          ) : null}
        </form>
      )}
    </div>
  );
}

/** A small picture for the slot's image box: a stack of component tiles, the newest in front. */
function NextReleasePicture() {
  return (
    <svg viewBox="0 0 130 100" className="house-row-picture" aria-hidden="true">
      <rect
        x="37"
        y="14"
        width="56"
        height="42"
        rx="7"
        className="house-row-faint"
        opacity="0.55"
      />
      <rect x="31" y="22" width="68" height="50" rx="8" className="house-row-faint" />
      <rect x="24.75" y="31.75" width="80.5" height="56.5" rx="9" className="house-row-front" />
      <rect x="35" y="44" width="30" height="4" rx="2" className="house-row-ink" />
      <rect x="35" y="55" width="50" height="3" rx="1.5" className="house-row-soft" />
      <rect x="35" y="63" width="40" height="3" rx="1.5" className="house-row-soft" />
      <rect x="35" y="74" width="18" height="6" rx="3" className="house-row-soft" />
      <circle cx="94" cy="46" r="3.5" className="house-row-new" />
    </svg>
  );
}

/**
 * The release email for the home page's sponsor slot: a picture and a line of copy, with the
 * site's usual field and button across the full width underneath.
 */
export function HouseAdRow({ source }: { source: string }) {
  const subscribed = useSubscribed();
  const [answered, setAnswered] = useState(false);
  const { isLoading, error, success, addSubscriber, setEmail, email } = useNewsletterSubscription(
    `${source}_email`,
    () => setAnswered(true),
  );
  const inputId = useId();
  const done = success || (subscribed && !answered);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    addSubscriber();
  };
  return (
    <div className="house-row" data-done={done ? "" : undefined}>
      <div className="house-row-image">
        <NextReleasePicture />
      </div>
      <p id={`${inputId}-message`} className="house-row-text" aria-live="polite">
        {done
          ? "You're on the list. The next release comes to your inbox."
          : error || "New components, in one short email when they ship."}
      </p>
      {done ? null : (
        <form className="house-ad-form house-row-form" onSubmit={submit} noValidate>
          <label htmlFor={inputId} className="sr-only">
            Email address
          </label>
          <input
            id={inputId}
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-message` : undefined}
          />
          <button type="submit" disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="size-3.5 animate-spin" aria-label="Subscribing" />
            ) : (
              "Subscribe"
            )}
          </button>
        </form>
      )}
    </div>
  );
}

/**
 * Our own card for a sponsor slot, for when no ad loads: either a GitHub star card or a release
 * email sign-up, picked when the slot fills. It fills whatever box the slot gives.
 */
export function HouseAd({ source }: { source: string }) {
  // Only rendered on the client after the ad fails, so a random pick can't mismatch the server.
  // A subscriber is never asked again; they get the star card, and an email card already on screen
  // turns into one when another form subscribes. The card that took the address keeps its answer.
  // Without a public repository there is nothing to star, so the slot always shows the email card,
  // and a subscriber sees it confirm their sign-up rather than ask for the address again.
  const [variant] = useState(() =>
    siteConfig.repo && (isSubscribed() || Math.random() < 0.5) ? "star" : "email",
  );
  const subscribed = useSubscribed();
  // Set once this card's own form gets an answer (subscribed, or already), so it keeps showing it.
  const [answered, setAnswered] = useState(false);
  return variant === "star" || (siteConfig.repo && subscribed && !answered) ? (
    <StarAd source={`${source}_star`} />
  ) : (
    <EmailAd
      source={`${source}_email`}
      onAnswered={() => setAnswered(true)}
      subscribed={subscribed && !answered}
    />
  );
}
