import { createReadStream, existsSync, realpathSync } from "node:fs";
import { createServer } from "node:http";
import { extname, relative, resolve, sep } from "node:path";

const MIME = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".json": "application/json",
  ".css": "text/css",
  ".map": "application/json",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain",
};

/** Decoded pathname from a request URL (`[[...slug]]` chunks arrive as `%5B%5B...slug%5D%5D`);
 * null on malformed input. */
function parseRequestPath(req) {
  try {
    return decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
  } catch {
    return null;
  }
}

/** Resolve urlPath under a canonical root (realpath), or null if outside root / missing. */
function resolveUnderRoot(rootReal, urlPath) {
  if (!urlPath || urlPath.includes("\0")) return null;
  const rel = urlPath === "/" ? "index.html" : urlPath.replace(/^\/+/, "");
  if (!rel || rel.includes("\\")) return null;

  const candidate = resolve(rootReal, rel);
  const relToRoot = relative(rootReal, candidate);
  if (relToRoot.startsWith(`..${sep}`) || relToRoot === "..") return null;

  let filePath;
  try {
    filePath = realpathSync(candidate);
  } catch {
    return null;
  }
  if (!filePath.startsWith(`${rootReal}${sep}`) && filePath !== rootReal) return null;
  if (!existsSync(filePath)) return null;
  return filePath;
}

/** Static server for a folder of plain files, such as `public/` for the self-hosted OG fonts.
 * Pages loaded into a browser need http://, not file://. */
export function startStaticServer(dir) {
  const root = realpathSync(resolve(dir));

  return new Promise((resolvePromise) => {
    const server = createServer((req, res) => {
      const urlPath = parseRequestPath(req);
      if (!urlPath) {
        res.writeHead(400);
        res.end("bad request");
        return;
      }
      const filePath = resolveUnderRoot(root, urlPath);
      if (!filePath) {
        res.writeHead(404);
        res.end("not found");
        return;
      }
      res.writeHead(200, { "content-type": MIME[extname(filePath)] || "application/octet-stream" });
      createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolvePromise(server));
  });
}

export function previewServerPort(server) {
  return server.address().port;
}

/** Static server for the exported site (`out/`). Pages resolve as `/path`, `/path.html` or
 * `/path/index.html`, the way the host serves them. */
export function startSiteServer(outDir) {
  const root = realpathSync(resolve(outDir));
  return new Promise((resolvePromise) => {
    const server = createServer((req, res) => {
      const urlPath = parseRequestPath(req);
      const filePath =
        urlPath &&
        [urlPath, `${urlPath}.html`, `${urlPath.replace(/\/$/, "")}/index.html`]
          .map((candidate) => resolveUnderRoot(root, candidate))
          .find((candidate) => candidate && extname(candidate));
      if (!filePath) {
        res.writeHead(404);
        res.end("not found");
        return;
      }
      res.writeHead(200, { "content-type": MIME[extname(filePath)] || "application/octet-stream" });
      createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => resolvePromise(server));
  });
}

// Chromium flags for filming and share cards: use the GPU. Headless Chromium otherwise renders
// WebGL in software, and a component that draws only a still frame there (it asks for
// failIfMajorPerformanceCaveat) would film as a still.
export const GPU_ARGS = [
  "--ignore-gpu-blocklist",
  ...(process.platform === "darwin" ? ["--use-angle=metal"] : []),
];
