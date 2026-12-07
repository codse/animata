import { createServerFn } from "@tanstack/react-start";

/** Sidebar and top bar data, also written to /_data/shell/index.json for the browser. */
export const getShell = createServerFn({ method: "GET" }).handler(async () => {
  const [{ loadShell }, { writeStaticData }] = await Promise.all([
    import("./shell.server"),
    import("./static-data"),
  ]);
  const shell = loadShell();
  await writeStaticData("shell", "", shell);
  return shell;
});

/** The component gallery's items. */
export const getGallery = createServerFn({ method: "GET" }).handler(async () => {
  const [{ loadGallery }, { writeStaticData }] = await Promise.all([
    import("./shell.server"),
    import("./static-data"),
  ]);
  const gallery = loadGallery();
  await writeStaticData("gallery", "", gallery);
  return gallery;
});

export type ShellData = Awaited<ReturnType<typeof getShell>>;
export type GalleryData = Awaited<ReturnType<typeof getGallery>>;
