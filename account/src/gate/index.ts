/**
 * Registry gate on animata.design/pro/r/*: checks a Pro token and serves one registry item from
 * private storage. The shadcn CLI sends the token from components.json as a Bearer header.
 */
import { type Env, intVar } from "../shared/env.ts";
import { hasAccess, type LicenceStatus } from "../shared/licence.ts";
import { type Track, tracker } from "../shared/metrics.ts";
import { pruneRateWindows, withinHourlyLimit } from "../shared/rate.ts";
import { isItemName, readItem } from "../shared/registry.ts";
import { bearerToken, sha256Hex } from "../shared/token.ts";
import { recordUse } from "../shared/use.ts";

type GateEnv = Pick<Env, "DB" | "PRO" | "ACCOUNT_ORIGIN" | "TOKEN_HOURLY_LIMIT">;

const HEADERS = {
  "cache-control": "private, no-store",
  "x-content-type-options": "nosniff",
};

function fail(status: number, message: string, extra: Record<string, string> = {}): Response {
  return Response.json({ error: message }, { status, headers: { ...HEADERS, ...extra } });
}

type TokenRow = {
  id: string;
  user_id: string;
  expires_at: string | null;
  revoked_at: string | null;
  last_used_at: string | null;
  status: LicenceStatus | null;
  /** 1 when this account has installed something before, with any of its tokens. */
  used_before: number;
};

/** Limits count in clock hours, so a token is free again at the next one. */
function secondsToNextHour(now: Date): number {
  return 3600 - Math.floor((now.getTime() % 3_600_000) / 1000);
}

export async function handleGate(
  request: Request,
  env: GateEnv,
  ctx?: ExecutionContext,
  track?: Track,
): Promise<Response> {
  const url = new URL(request.url);
  const match = /^\/pro\/r\/([^/]+)\.json$/.exec(url.pathname);
  if (!match) return fail(404, "Not found.");
  if (request.method !== "GET" && request.method !== "HEAD")
    return fail(405, "Method not allowed.", { allow: "GET, HEAD" });
  const name = match[1];
  if (!isItemName(name)) return fail(404, "Not found.");

  const account = `${env.ACCOUNT_ORIGIN}/`;
  const token = bearerToken(request.headers.get("authorization"));
  if (!token) {
    return fail(
      401,
      `Animata Pro needs a token. Create one at ${account} and set ANIMATA_PRO_TOKEN.`,
      {
        "www-authenticate": 'Bearer realm="animata-pro"',
      },
    );
  }

  const hash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `select t.id, t.user_id, t.expires_at, t.revoked_at, t.last_used_at,
            (select l.status from licence l where l.user_id = t.user_id
              order by l.status in ('active', 'trialing', 'past_due') desc limit 1) as status,
            exists (select 1 from pro_token u
              where u.user_id = t.user_id and u.last_used_at is not null) as used_before
       from pro_token t
      where t.hash = ?1`,
  )
    .bind(hash)
    .first<TokenRow>();
  const now = new Date();
  if (!row || row.revoked_at || (row.expires_at && row.expires_at <= now.toISOString())) {
    return fail(401, `This token is not valid. Create a new one at ${account}`, {
      "www-authenticate": 'Bearer realm="animata-pro", error="invalid_token"',
    });
  }
  if (!hasAccess(row.status ? { status: row.status } : null)) {
    return fail(403, `This account has no active Animata Pro licence. See ${account}`);
  }
  if (!(await withinHourlyLimit(env.DB, row.id, intVar(env.TOKEN_HOURLY_LIMIT, 300), now))) {
    return fail(429, "Too many requests for this token. Try again within the hour.", {
      "retry-after": String(secondsToNextHour(now)),
    });
  }

  const item = await readItem(env.PRO, name);
  if (!item) return fail(404, `No Pro component named ${name}.`);

  // Record use at most once a minute per token, without holding up the response.
  if (!row.last_used_at || now.getTime() - Date.parse(row.last_used_at) > 60_000) {
    const write = env.DB.prepare("update pro_token set last_used_at = ?1 where id = ?2")
      .bind(now.toISOString(), row.id)
      .run();
    ctx ? ctx.waitUntil(write) : await write;
  }
  // Which components buyers use, and how many buyers ever install one.
  if (request.method === "GET") {
    const use = { userId: row.user_id, item: name, via: row.id };
    const write = recordUse(env.DB, use, now).then((counted) => {
      if (counted) track?.("pro_installed", { component: name, first_install: !row.used_before });
    });
    ctx ? ctx.waitUntil(write) : await write;
  }
  return new Response(request.method === "HEAD" ? null : item, {
    headers: { ...HEADERS, "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  fetch: (request: Request, env: Env, ctx: ExecutionContext) =>
    handleGate(request, env, ctx, tracker(env, ctx)),
  scheduled: async (_event: ScheduledController, env: Env) => pruneRateWindows(env.DB),
} satisfies ExportedHandler<Env>;
