import { createServerFn } from "@tanstack/react-start";

/** The /pro page's list of Pro components, also written to /_data/pro/index.json. */
export const getProPage = createServerFn({ method: "GET" }).handler(async () => {
  const [{ getComponentLibrary }, { launchToday }, { writeStaticData }] = await Promise.all([
    import("@/lib/component-library"),
    import("@/lib/pro-launch"),
    import("./static-data"),
  ]);
  const items = getComponentLibrary()
    .filter((item) => item.pro)
    .map(({ title, description, href, categoryTitle }) => ({
      title,
      description,
      href,
      categoryTitle,
    }))
    .sort((a, b) => a.title.localeCompare(b.title));
  const page = { items, builtOn: launchToday() };
  await writeStaticData("pro", "", page);
  return page;
});

export type ProPageData = Awaited<ReturnType<typeof getProPage>>;
