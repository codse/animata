import { createServerFn } from "@tanstack/react-start";
import type { ComponentGroupSlug } from "@/lib/component-taxonomy";

type BrowseInput = { group: ComponentGroupSlug; category?: string };

/** Head tags for a gallery page; also written to /_data/browse/<group>/<category>.json. */
export const getBrowseHead = createServerFn({ method: "GET" })
  .validator((input: BrowseInput) => input)
  .handler(async ({ data }) => {
    const [{ loadBrowseHead }, { writeStaticData }] = await Promise.all([
      import("./browse.server"),
      import("./static-data"),
    ]);
    const head = await loadBrowseHead(data.group, data.category);
    await writeStaticData("browse", `${data.group}/${data.category ?? "index"}`, head);
    return head;
  });

export type BrowseHead = Awaited<ReturnType<typeof getBrowseHead>>;
