"use client";

import { lazy, Suspense } from "react";
import { useFirstInteraction } from "@/hooks/use-first-interaction";

// A prompt whose code fails to load (offline, or a redeploy) is left out; the page stays as it is.
const Nothing = (): React.ReactNode => null;
const ExitIntent = lazy(() =>
  import("@/components/exit-intent").then(
    (module) => ({ default: module.ExitIntent }),
    () => ({ default: Nothing }),
  ),
);
const SignupToast = lazy(() =>
  import("@/components/signup-toast").then(
    (module) => ({ default: module.SignupToast }),
    () => ({ default: Nothing }),
  ),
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
