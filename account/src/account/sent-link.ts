/** The last sign-in link this browser asked for, kept in a cookie so the page that follows can be
 * reloaded, can count down, and can offer to send the link again. The cookie holds no secret. */

export const LINK_SECONDS = 600;
/** How long the page waits before it offers to send the link again. */
export const RESEND_SECONDS = 30;
export const LINKS_PER_HOUR = 5;

const COOKIE = "animata_link";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => EMAIL.test(value) && value.length <= 254;

export type SentLink = {
  email: string;
  /** When the newest link was sent, in milliseconds. */
  at: number;
  /** How many times it was sent. Above one, the page says it was sent again. */
  sends: number;
};

export function readSentLink(cookies: string | null): SentLink | null {
  const value = (cookies ?? "")
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const match = /^(\d{1,15})\.(\d{1,3})\.(.+)$/.exec(value ?? "");
  if (!match) return null;
  try {
    const email = decodeURIComponent(match[3]);
    return isEmail(email) ? { email, at: Number(match[1]), sends: Number(match[2]) } : null;
  } catch {
    return null;
  }
}

/** The Set-Cookie value that remembers a link, or forgets it when `link` is null. */
export function sentLinkCookie(link: SentLink | null, secure: boolean): string {
  const value = link ? `${link.at}.${link.sends}.${encodeURIComponent(link.email)}` : "";
  return [
    `${COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${link ? 3600 : 0}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

/** Milliseconds until a link sent at `at` stops working, never below zero or above its full life. */
export const linkTimeLeft = (at: number, now = Date.now()) =>
  Math.min(LINK_SECONDS * 1000, Math.max(0, at + LINK_SECONDS * 1000 - now));

export type Mailbox = {
  name: "Gmail" | "Outlook" | "iCloud" | "Proton" | "Yahoo";
  url: string;
  domains: RegExp;
};

const MAILBOXES: Mailbox[] = [
  { name: "Gmail", url: "https://mail.google.com/", domains: /^(gmail|googlemail)\.com$/ },
  {
    name: "Outlook",
    url: "https://outlook.live.com/mail/",
    domains: /^(outlook|hotmail|live|msn)\.com$/,
  },
  { name: "iCloud", url: "https://www.icloud.com/mail", domains: /^(icloud|me|mac)\.com$/ },
  {
    name: "Proton",
    url: "https://mail.proton.me/",
    domains: /^(proton\.me|protonmail\.com|pm\.me)$/,
  },
  { name: "Yahoo", url: "https://mail.yahoo.com/", domains: /^(yahoo|ymail)\.com$/ },
];

/** Three inboxes the page offers to open. The one the address belongs to comes first. */
export function mailboxesFor(email: string): Mailbox[] {
  const domain = email.slice(email.lastIndexOf("@") + 1).toLowerCase();
  const own = MAILBOXES.filter((mailbox) => mailbox.domains.test(domain));
  return [...own, ...MAILBOXES.filter((mailbox) => !own.includes(mailbox))].slice(0, 3);
}
