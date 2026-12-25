import { renderToStaticMarkup } from "react-dom/server";
import type { Env } from "../shared/env.ts";

/** Sends the sign-in link through the transactional email API. */
export async function sendSignInEmail(env: Env, email: string, url: string): Promise<void> {
  const body = renderToStaticMarkup(
    <>
      <p>Use this link to sign in to Animata. It works once, for the next 10 minutes.</p>
      <p>
        <a href={url}>Sign in to Animata</a>
      </p>
      <p>If you did not ask to sign in, you can ignore this email.</p>
    </>,
  );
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
      body,
    }),
  });
  if (!response.ok) throw new Error(`sign-in email failed with ${response.status}`);
}
