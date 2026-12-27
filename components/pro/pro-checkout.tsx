"use client";

import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";
import { ProBlinds } from "./pro-blinds";

const PADDLE_JS = "https://cdn.paddle.com/paddle/v2/paddle.js";

type Paddle = {
  Environment: { set: (environment: "sandbox") => void };
  Initialize: (options: {
    token: string;
    eventCallback: (event: { name?: string }) => void;
  }) => void;
  Checkout: { open: (options: { transactionId: string; settings: object }) => void };
};

declare global {
  interface Window {
    Paddle?: Paddle;
    /** The checkout to open, taken out of the address before anything else ran (see __root.tsx). */
    animataCheckout?: string;
  }
}

/** Added only when there is a checkout to open, so nobody else loads the payment script. */
function loadPaddle(): Promise<Paddle> {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = PADDLE_JS;
    script.onload = () => (window.Paddle ? resolve(window.Paddle) : reject(new Error("blocked")));
    script.onerror = () => reject(new Error("blocked"));
    document.head.append(script);
  });
}

async function checkoutSettings() {
  const response = await fetch(`${siteConfig.accountUrl}/api/checkout`);
  const settings = (await response.json()) as { token?: string; environment?: string };
  if (!response.ok || !settings.token) throw new Error("checkout is not set up");
  return { token: settings.token, sandbox: settings.environment !== "production" };
}

export type ProCheckoutState = "idle" | "opening" | "open" | "failed";

/**
 * Opens the checkout that the account app started, over the page. The buyer comes back from there
 * signed in, with the checkout's id in the address.
 */
export function useProCheckout(): ProCheckoutState {
  const [state, setState] = useState<ProCheckoutState>("idle");
  useEffect(() => {
    const transactionId = window.animataCheckout;
    if (!transactionId) return;
    window.animataCheckout = undefined;
    setState("opening");
    // Someone who leaves the page while it loads gets no checkout over the next one.
    let left = false;
    Promise.all([loadPaddle(), checkoutSettings()])
      .then(([paddle, { token, sandbox }]) => {
        if (left) return;
        if (sandbox) paddle.Environment.set("sandbox");
        paddle.Initialize({
          token,
          eventCallback: ({ name }) => {
            if (name === "checkout.loaded") setState("open");
            if (name === "checkout.closed") setState("idle");
            if (name === "checkout.error") setState("failed");
          },
        });
        paddle.Checkout.open({
          transactionId,
          settings: {
            displayMode: "overlay",
            theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
            // The account page waits for the payment to arrive, then shows Pro.
            successUrl: `${siteConfig.accountUrl}/?checkout=done`,
            allowLogout: false,
          },
        });
      })
      .catch(() => setState("failed"));
    return () => {
      left = true;
    };
  }, []);
  return state;
}

/**
 * The button that buys Pro, with a note beside it, or under it when the button is `wide`. It asks the account app to start a checkout,
 * which first signs the buyer in if it has to. Before checkout opens, it leads to an account.
 */
export function ProBuy({
  open,
  checkout,
  onBuy,
  label = "Get Pro",
  wide = false,
  children,
}: {
  open: boolean;
  checkout: ProCheckoutState;
  /** Runs on a press, before the browser leaves the page. */
  onBuy: () => void;
  /** What the button says once checkout is open. */
  label?: string;
  /** Fills the page's width. For the one place where the page asks for the purchase. */
  wide?: boolean;
  children: ReactNode;
}) {
  const [sent, setSent] = useState(false);
  useEffect(() => {
    // Back from the next page, the browser may show this one as it was left.
    const reset = (event: PageTransitionEvent) => event.persisted && setSent(false);
    addEventListener("pageshow", reset);
    return () => removeEventListener("pageshow", reset);
  }, []);
  const busy = sent || checkout === "opening";
  return (
    <div className={cn("pro-page-buy", wide && "pro-page-buy-wide")}>
      {open || checkout !== "idle" ? (
        <form
          method="post"
          action={`${siteConfig.accountUrl}/checkout`}
          onSubmit={() => {
            setSent(true);
            onBuy();
          }}
        >
          <Button asChild size="lg">
            <button type="submit" disabled={busy}>
              {wide && <ProBlinds open={busy} />}
              <span>{busy ? "Opening checkout…" : label}</span>
            </button>
          </Button>
        </form>
      ) : (
        <Button asChild size="lg">
          <a href={`${siteConfig.accountUrl}/`} onClick={onBuy}>
            {wide && <ProBlinds open={false} />}
            <span>Create your account</span>
          </a>
        </Button>
      )}
      <p role={checkout === "failed" ? "alert" : undefined}>
        {checkout === "failed" ? (
          <>
            <strong>The checkout couldn’t open</strong>
            <span>If you block content, allow it on this page and try again.</span>
          </>
        ) : (
          children
        )}
      </p>
    </div>
  );
}
