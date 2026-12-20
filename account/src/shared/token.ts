/** Pro tokens: `anp_` plus 40 random base62 characters (about 238 bits). Only the hash is stored. */

const ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const BODY_LENGTH = 40;
export const TOKEN_PREFIX = "anp_";
const TOKEN_PATTERN = /^anp_[0-9A-Za-z]{40}$/;

export function newToken(): string {
  let body = "";
  // Rejection sampling keeps every character equally likely: 62 * 4 = 248 is the largest multiple below 256.
  while (body.length < BODY_LENGTH) {
    for (const byte of crypto.getRandomValues(new Uint8Array(64))) {
      if (byte < 248 && body.length < BODY_LENGTH) body += ALPHABET[byte % 62];
    }
  }
  return TOKEN_PREFIX + body;
}

export function looksLikeToken(value: string): boolean {
  return TOKEN_PATTERN.test(value);
}

export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** The token from an `Authorization: Bearer …` header, or null when it is missing or malformed. */
export function bearerToken(header: string | null): string | null {
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "");
  return match && looksLikeToken(match[1]) ? match[1] : null;
}
