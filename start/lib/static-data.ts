/** Same path as start/server/static-data.ts, for the browser. */
export const dataPath = (kind: string, key: string) => `/_data/${kind}/${key || "index"}.json`;

const cache = new Map<string, Promise<unknown>>();

/** Fetches prerendered page data; one request per page, shared by preload and navigation. */
export function fetchStaticData<T>(kind: string, key: string): Promise<T> {
  const url = dataPath(kind, key);
  let request = cache.get(url);
  if (!request) {
    request = fetch(url).then((response) => {
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return response.json();
    });
    request.catch(() => cache.delete(url));
    cache.set(url, request);
  }
  return request as Promise<T>;
}

/** In the built site the browser reads prerendered JSON; in dev it calls the server function. */
export const readsStaticData = typeof window !== "undefined" && import.meta.env.PROD;
