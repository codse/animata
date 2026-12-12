// Pro components get gallery recordings and share cards like the rest of the library, but their
// manifest entries live in the Pro repo (web/lib/pro/<name>), so the public manifests only name
// public pages. scripts/pro.mjs mounts those files at lib/pro/<name>; the site merges them in.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

const readJSON = (p) => JSON.parse(readFileSync(p, "utf8"));

/** Docs pages mounted from the Pro repo by scripts/pro.mjs ("content/docs/<cat>/<name>.mdx"). */
export function mountedProPages(root) {
  const file = join(root, "pro", "mounted.json");
  if (!existsSync(file)) return new Set();
  return new Set(readJSON(file).files.filter((f) => f.startsWith("content/docs/")));
}

/** Record a file written beside the mounted ones, so `pro.mjs unmount` removes it too. */
function listMounted(root, file) {
  const manifest = join(root, "pro", "mounted.json");
  const data = readJSON(manifest);
  const rel = relative(root, file).split(sep).join("/");
  if (data.files.includes(rel)) return;
  data.files.push(rel);
  writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
}

/** Where a Pro manifest is read (the mounted copy) and written (the copy plus the Pro checkout). */
export function proManifestPaths(root, name) {
  const mounted = join(root, "lib", "pro", name);
  const checkout = process.env.PRO_SOURCE
    ? resolve(process.env.PRO_SOURCE)
    : existsSync(join(root, "pro", "repo"))
      ? join(root, "pro", "repo")
      : null;
  return { mounted, source: checkout ? join(checkout, "web", "lib", "pro", name) : null };
}

/**
 * Read the public manifest and, when Pro is mounted, the Pro one. Returns the merged entries and
 * a save(entries) that writes each entry back to the file it belongs in: keys `isPro` claims go
 * to the Pro manifest, the rest to the public one.
 */
export function openManifests(root, publicFile, name, isPro) {
  const pro = proManifestPaths(root, name);
  const proMounted = mountedProPages(root).size > 0;
  const publicEntries = existsSync(publicFile) ? readJSON(publicFile) : {};
  const proEntries = proMounted && existsSync(pro.mounted) ? readJSON(pro.mounted) : {};
  const proKeys = new Set(Object.keys(proEntries));
  const entries = { ...publicEntries, ...proEntries };

  const sorted = (object) =>
    Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)));
  const write = (file, object) => {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(sorted(object), null, 2)}\n`);
  };

  function save(next) {
    const toPublic = {};
    const toPro = {};
    for (const [key, value] of Object.entries(next)) {
      if (isPro(key) || proKeys.has(key)) toPro[key] = value;
      else toPublic[key] = value;
    }
    write(publicFile, toPublic);
    const written = [publicFile];
    if (Object.keys(toPro).length || proKeys.size) {
      if (!proMounted) throw new Error(`Pro entries to save but Pro is not mounted (${name})`);
      if (!pro.source) {
        throw new Error(
          `Set PRO_SOURCE to your Pro checkout so the Pro entries can be saved to web/lib/pro/${name}`,
        );
      }
      write(pro.mounted, toPro);
      listMounted(root, pro.mounted);
      write(pro.source, toPro);
      written.push(pro.source);
    }
    return written;
  }

  return { entries, proMounted, save, isPro: (key) => proKeys.has(key) || isPro(key) };
}
