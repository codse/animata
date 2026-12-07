import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

/**
 * Page data is written next to the prerendered HTML at a path the browser can name without any
 * work (/_data/<kind>/<key>.json), so a click can start the request before anything renders.
 */
export const dataPath = (kind: string, key: string) => `/_data/${kind}/${key || "index"}.json`;

export async function writeStaticData(kind: string, key: string, value: unknown) {
  const out = process.env.TSS_CLIENT_OUTPUT_DIR;
  if (process.env.NODE_ENV !== "production" || !out) return;
  const file = join(out, dataPath(kind, key));
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value));
}
