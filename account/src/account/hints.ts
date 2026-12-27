/** What animata.design may know about a visitor's account. These cookies hold no secret and open
 * nothing: they only decide what the site shows. */

import type { Env } from "../shared/env.ts";

function siteHint(env: Pick<Env, "ACCOUNT_ORIGIN" | "HINT_COOKIE_DOMAIN">, name: string) {
  return (on: boolean): string => {
    const parts = [
      `${name}=${on ? "1" : ""}`,
      "Path=/",
      "SameSite=Lax",
      on ? "Max-Age=2592000" : "Max-Age=0",
    ];
    if (env.HINT_COOKIE_DOMAIN) parts.push(`Domain=${env.HINT_COOKIE_DOMAIN}`);
    if (env.ACCOUNT_ORIGIN.startsWith("https://")) parts.push("Secure");
    return parts.join("; ");
  };
}

type HintEnv = Parameters<typeof siteHint>[0];

/** Someone is signed in, so the site can ask for source code and link to the account. */
export const signedInHint = (env: HintEnv, on: boolean) => siteHint(env, "animata_signed_in")(on);

/** They have Pro, so the site leaves out its Pro ads. */
export const proHint = (env: HintEnv, on: boolean) => siteHint(env, "animata_pro")(on);
