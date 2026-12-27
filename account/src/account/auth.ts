import { betterAuth } from "better-auth";
import { magicLink } from "better-auth/plugins";
import type { Env } from "../shared/env.ts";
import { sendSignInEmail } from "./email/send.ts";
import { LINK_SECONDS } from "./sent-link.ts";

/** Local development only: without an email key, sign-in links are printed to the dev server log. */
export const localDev = (env: Env) => env.ACCOUNT_ORIGIN.startsWith("http://localhost:");
export const emailSignIn = (env: Env) => !!env.PLUNK_SECRET_KEY || localDev(env);
export const githubSignIn = (env: Env) => !!(env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET);

/** One Better Auth instance per request: bindings and secrets come from the request's env. */
export function createAuth(env: Env, onNewAccount?: () => void) {
  return betterAuth({
    appName: "Animata",
    database: env.DB,
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.ACCOUNT_ORIGIN,
    basePath: "/api/auth",
    trustedOrigins: [env.ACCOUNT_ORIGIN],
    socialProviders: githubSignIn(env)
      ? { github: { clientId: env.GITHUB_CLIENT_ID!, clientSecret: env.GITHUB_CLIENT_SECRET! } }
      : {},
    plugins: emailSignIn(env)
      ? [
          magicLink({
            expiresIn: LINK_SECONDS,
            sendMagicLink: async ({ email, url }) => {
              if (!env.PLUNK_SECRET_KEY && localDev(env))
                console.log(`[dev] sign-in link for ${email}: ${url}`);
              else await sendSignInEmail(env, email, url);
            },
          }),
        ]
      : [],
    databaseHooks: { user: { create: { after: async () => onNewAccount?.() } } },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    advanced: {
      cookiePrefix: "animata",
      // Session cookies stay on the account host: no Domain attribute, so animata.design never sees them.
      useSecureCookies: env.ACCOUNT_ORIGIN.startsWith("https://"),
      defaultCookieAttributes: { sameSite: "lax", httpOnly: true },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
