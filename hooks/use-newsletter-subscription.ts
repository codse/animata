"use client";
import { useState } from "react";

import { trackEvent } from "@/lib/events";

const plunkApiUrl = "https://next-api.useplunk.com/v1/track";
const plunkApiKey = process.env.NEXT_PUBLIC_PLUNK_API_KEY;

export default function useNewsletterSubscription(source = "unknown") {
  const initialState = {
    email: "",
    isLoading: false,
    error: "",
    success: false,
  };
  const [state, setState] = useState(initialState);

  const setEmail = (email: string) => {
    setState({ ...state, email });
  };

  const addSubscriber = async () => {
    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(state.email)) {
      setState({
        ...state,
        error: "Enter a valid email address.",
      });
      return;
    }

    setState({ ...state, isLoading: true });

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
        setState({
          ...initialState,
          isLoading: false,
          success: true,
        });
        return;
      }

      if (response.status === 409) {
        setState({
          ...state,
          isLoading: false,
          error: "This email is already subscribed.",
        });
        return;
      }

      setState({ ...state, isLoading: false, error: "Couldn't subscribe. Try again." });
    } catch {
      setState({
        ...state,
        isLoading: false,
        error: "Couldn't subscribe. Check your connection and try again.",
      });
    }
  };

  return { ...state, addSubscriber, setEmail };
}
