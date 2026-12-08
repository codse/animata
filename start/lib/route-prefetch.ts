let prefetched = false;

/**
 * Downloads the code and CSS of docs pages ahead of the first click. The modules are fetched and
 * compiled but not run until the reader opens a page, so this costs bandwidth on an idle network
 * and almost no main-thread time. The list is written at build time.
 */
export function prefetchDocsRoute() {
  if (prefetched) return;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  prefetched = true;
  fetch("/_data/preloads/docs.json")
    .then((response) => (response.ok ? (response.json() as Promise<string[]>) : []))
    .then((files) => {
      for (const href of files) {
        if (document.querySelector(`link[href="${href}"], script[src="${href}"]`)) continue;
        // modulepreload, the hint the bundler itself uses, so the module loader takes the file
        // over even mid-download and the bundler's own preloads see it as already requested.
        const link = document.createElement("link");
        if (href.endsWith(".js")) link.rel = "modulepreload";
        else if (href.endsWith(".css")) {
          link.rel = "preload";
          link.as = "style";
        } else continue;
        link.href = href;
        document.head.append(link);
      }
    })
    .catch(() => {
      prefetched = false;
    });
}
