"use client";

import { type FormEvent, useState } from "react";
import { FooterSubscribe } from "@/components/footer-subscribe";
import { PixelReveal } from "@/components/pixel-reveal";
import useNewsletterSubscription from "@/hooks/use-newsletter-subscription";
import { useSubscribed } from "@/lib/visitor";

/** Sign-up at the end of the gallery, for readers who scrolled through every component. */
export function GallerySubscribe() {
  const { isLoading, error, success, addSubscriber, setEmail, email } =
    useNewsletterSubscription("gallery_end");
  // Someone who subscribed elsewhere isn't asked again, even while this form is on screen; someone
  // who used this form keeps its answer, whether that is success or "already subscribed".
  const subscribed = useSubscribed();
  const [submitted, setSubmitted] = useState(false);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    addSubscriber();
  };
  if (subscribed && !submitted) return null;
  return (
    <PixelReveal
      as="section"
      className="collection-subscribe"
      aria-labelledby="gallery-subscribe-title"
    >
      <div className="collection-subscribe-copy">
        <p className="collection-subscribe-eyebrow">Release email</p>
        <h2 id="gallery-subscribe-title">Get the next components first.</h2>
        <p>
          One short email when a release ships, with the new components and how to install them.
          Nothing else.
        </p>
      </div>
      <FooterSubscribe
        className="collection-subscribe-form"
        email={email}
        onEmailChange={setEmail}
        onSubmit={submit}
        isLoading={isLoading}
        success={success}
        error={error}
      />
    </PixelReveal>
  );
}
