/** Remembers, through a sign-in, that someone pressed Get Pro, so the checkout opens right after.
 * Only a press on /pro or an account page sets it, and it is used once. */
const COOKIE = "animata_buying";

/** As long as a sign-in link lives, with some room to read the email. */
const SECONDS = 3600;

export function buyingCookie(on: boolean, secure: boolean): string {
  return [
    `${COOKIE}=${on ? "1" : ""}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${on ? SECONDS : 0}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

export const isBuying = (cookies: string | null): boolean =>
  /(?:^|;\s*)animata_buying=1(?:;|$)/.test(cookies ?? "");
