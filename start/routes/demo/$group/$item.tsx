import { createFileRoute, notFound } from "@tanstack/react-router";
import { DemoExperience } from "@/app/demo/demo-experience";
import { demoThemeColor, findItem } from "@/app/demo/demos";
import { siteConfig } from "@/config/site";

/** A demo on its own page, outside the library shell. */
export const Route = createFileRoute("/demo/$group/$item")({
  loader: ({ params }) => {
    if (!findItem(params.group, params.item)) throw notFound();
    return null;
  },
  head: ({ params }) => {
    const found = findItem(params.group, params.item);
    if (!found) return { meta: [{ title: "Demo - animata" }] };
    const title = `${found.group.label} · ${found.item.label} — animata`;
    return {
      meta: [
        { title },
        { name: "description", content: found.group.phrase },
        { name: "robots", content: "noindex, nofollow" },
        { property: "og:title", content: title },
        { property: "og:description", content: found.group.phrase },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:creator", content: "@animata.design" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: found.group.phrase },
        { name: "twitter:image", content: siteConfig.ogImage },
        { name: "theme-color", content: demoThemeColor(found.item, found.group) },
      ],
    };
  },
  component: DemoPage,
});

function DemoPage() {
  const { group, item } = Route.useParams();
  return <DemoExperience groupSlug={group} itemSlug={item} />;
}
