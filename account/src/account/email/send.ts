import type { Env } from "../../shared/env.ts";
import { signInEmailHtml } from "./sign-in-email.tsx";

async function send(env: Env, email: { to: string; subject: string; body: string }) {
  const response = await fetch("https://next-api.useplunk.com/v1/send", {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.PLUNK_SECRET_KEY}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({ ...email, from: { name: "Animata", email: "hello@animata.design" } }),
  });
  if (!response.ok) throw new Error(`email failed with ${response.status}`);
}

/** Sends the sign-in link through the transactional email API. */
export const sendSignInEmail = (env: Env, email: string, url: string) =>
  send(env, {
    to: email,
    subject: "Your Animata sign-in link",
    body: signInEmailHtml(url, env.ACCOUNT_ORIGIN),
  });

/** Tells us that someone paid for Pro twice, so the second payment can be refunded. */
export async function sendPaidTwiceEmail(env: Env, to: string, transactionId: string) {
  await send(env, {
    to,
    subject: `Refund needed: ${transactionId} paid for Pro twice`,
    body: `<p>An account that already has Animata Pro paid again. Refund transaction ${transactionId} in the payment dashboard. First check that the account's other purchase has not been refunded since: that one keeps its Pro.</p>`,
  });
}
