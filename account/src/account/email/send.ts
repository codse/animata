import type { Env } from "../../shared/env.ts";
import { signInEmailHtml } from "./sign-in-email.tsx";

/** Sends the sign-in link through the transactional email API. */
export async function sendSignInEmail(env: Env, email: string, url: string): Promise<void> {
  const response = await fetch("https://next-api.useplunk.com/v1/send", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.PLUNK_SECRET_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      to: email,
      from: { name: "Animata", email: "hello@animata.design" },
      subject: "Your Animata sign-in link",
      body: signInEmailHtml(url, env.ACCOUNT_ORIGIN),
    }),
  });
  if (!response.ok) throw new Error(`sign-in email failed with ${response.status}`);
}
