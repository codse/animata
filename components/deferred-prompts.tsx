"use client";

import { lazy, Suspense } from "react";
import { useFirstInteraction } from "@/hooks/use-first-interaction";

const ExitIntent = lazy(() =>
  import("@/components/exit-intent").then((module) => ({ default: module.ExitIntent })),
);
const SignupToast = lazy(() =>
  import("@/components/signup-toast").then((module) => ({ default: module.SignupToast })),
);

/**
 * The sign-up prompts only ever appear after the reader has spent time on the page, so their code
 * loads once the reader has engaged and the page is quiet, not with the page itself.
 */
export function DeferredExitIntent() {
  const ready = useFirstInteraction();
  return ready ? (
    <Suspense fallback={null}>
      <ExitIntent />
    </Suspense>
  ) : null;
}

export function DeferredSignupToast() {
  const ready = useFirstInteraction();
  return ready ? (
    <Suspense fallback={null}>
      <SignupToast />
    </Suspense>
  ) : null;
}
