"use client";

import { Component, type ReactNode } from "react";

import { trackEvent } from "@/lib/events";

type Props = {
  /** Story id, sent with the error report. */
  story: string;
  /** What to show instead of the failed part. Omit to show nothing. */
  fallback?: (error: Error) => ReactNode;
  children: ReactNode;
};

/**
 * Keeps an error inside the part of the stage that threw. Without it, a demo that breaks with
 * some prop value takes down the whole page. Remount with a new key to try again.
 */
export class PreviewBoundary extends Component<Props, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: unknown) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
    trackEvent({
      name: "demo_error",
      properties: {
        story: this.props.story,
        message: String(error instanceof Error ? error.message : error).slice(0, 200),
      },
    });
  }

  render() {
    const { error } = this.state;
    if (error) return this.props.fallback?.(error) ?? null;
    return this.props.children;
  }
}
