/**
 * Pro registry files in private storage: `releases/<release>/r/<category>-<name>.json`, with the
 * live release named in `latest`. Only the Pro release step writes there.
 */

const ITEM_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isItemName(name: string): boolean {
  return name.length <= 120 && ITEM_PATTERN.test(name);
}

let cached: { release: string; until: number } | null = null;

export async function latestRelease(bucket: R2Bucket, now = Date.now()): Promise<string | null> {
  if (cached && cached.until > now) return cached.release;
  const object = await bucket.get("latest");
  const release = (await object?.text())?.trim() ?? "";
  if (!/^[0-9a-zA-Z._-]{1,64}$/.test(release)) return null;
  cached = { release, until: now + 60_000 };
  return release;
}

export async function readItem(bucket: R2Bucket, name: string): Promise<string | null> {
  if (!isItemName(name)) return null;
  const release = await latestRelease(bucket);
  if (!release) return null;
  const object = await bucket.get(`releases/${release}/r/${name}.json`);
  return object ? object.text() : null;
}
