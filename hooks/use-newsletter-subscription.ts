"use client";
import { useState } from "react";

import { trackEvent } from "@/lib/events";
import { markSubscribed } from "@/lib/visitor";

const plunkApiUrl = "https://next-api.useplunk.com/v1/track";
const plunkApiKey = process.env.NEXT_PUBLIC_PLUNK_API_KEY;

export default function useNewsletterSubscription(
  source = "unknown",
  /** Called as the address is recorded, in the same update, before shared state retires forms. */
  onAnswered?: () => void,
) {
  const initialState = {
    email: "",
    isLoading: false,
    error: "",
    success: false,
    /** The service said this address is already on the list. */
    alreadySubscribed: false,
  };
  const [state, setState] = useState(initialState);

  const setEmail = (email: string) => {
    // Editing the address clears the last error, so a fixed address no longer reads as invalid.
    setState((current) => ({ ...current, email, error: "" }));
  };

  // Failures keep whatever the field holds now, including edits made while the request ran.
  const fail = (error: string) => setState((current) => ({ ...current, isLoading: false, error }));

  const addSubscriber = async () => {
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(state.email)) {
      setState((current) => ({ ...current, error: "Enter a valid email address." }));
      return;
    }

    setState((current) => ({ ...current, isLoading: true, error: "" }));

    const options = {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${plunkApiKey}`,
      },
      body: JSON.stringify({
        event: "newsletter_subscription",
        email: state.email,
        subscribed: true,
        data: {
          project_id: "animata",
          source,
        },
      }),
    };

    try {
      const response = await fetch(plunkApiUrl, options);

      if (response.status >= 200 && response.status < 300) {
        trackEvent({
          name: "newsletter_subscribe",
          properties: { source },
        });
        onAnswered?.();
        markSubscribed();
        setState({
          ...initialState,
          isLoading: false,
          success: true,
        });
        return;
      }

      if (response.status === 409) {
        // Already on the list counts as subscribed, so the site stops asking.
        onAnswered?.();
        markSubscribed();
        setState((current) => ({
          ...current,
          isLoading: false,
          alreadySubscribed: true,
          error: "This email is already subscribed.",
        }));
        return;
      }

      fail("Couldn't subscribe. Try again.");
    } catch {
      fail("Couldn't subscribe. Check your connection and try again.");
    }
  };

  // This form got its own answer about the address: subscribed now, or already. A failed or
  // invalid attempt is not an answer, so another form subscribing still retires this one.
  const answered = state.success || state.alreadySubscribed;
  return { ...state, answered, addSubscriber, setEmail };
}
