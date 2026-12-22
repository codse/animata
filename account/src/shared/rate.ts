/** Fixed one-hour windows counted in D1, shared by every Worker instance. */

export function hourWindow(now: Date): string {
  return now.toISOString().slice(0, 13);
}

/** Counts one use of `key` in the current hour; true while the count is within `limit`. */
export async function withinHourlyLimit(
  db: D1Database,
  key: string,
  limit: number,
  now = new Date(),
): Promise<boolean> {
  const row = await db
    .prepare(
      `insert into token_rate (token_id, window, count) values (?1, ?2, 1)
       on conflict (token_id, window) do update set count = count + 1
       returning count`,
    )
    .bind(key, hourWindow(now))
    .first<{ count: number }>();
  return (row?.count ?? 0) <= limit;
}

/** Drops windows older than a day; run now and then, it keeps the table small. */
export async function pruneRateWindows(db: D1Database, now = new Date()): Promise<void> {
  const cutoff = hourWindow(new Date(now.getTime() - 24 * 3600 * 1000));
  await db.prepare("delete from token_rate where window < ?1").bind(cutoff).run();
}
