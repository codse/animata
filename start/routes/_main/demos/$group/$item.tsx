import { createFileRoute, notFound } from "@tanstack/react-router";
import { findItem, libraryDemoHref } from "@/app/demo/demos";
import { siteConfig } from "@/config/site";
import { metadataToHead } from "../../../../lib/metadata-to-head";

export const Route = createFileRoute("/_main/demos/$group/$item")({
  loader: ({ params }) => {
    if (!findItem(params.group, params.item)) throw notFound();
    return null;
  },
  head: ({ params }) => {
    const found = findItem(params.group, params.item);
    if (!found) return {};
    const title = `${found.group.label} demo: ${found.item.label}`;
    const href = libraryDemoHref(found.group, found.item);
    // Demos show components in a full page; the component docs are the pages to index.
    return metadataToHead({
      title,
      description: found.group.phrase,
      robots: { index: false, follow: true },
      alternates: { canonical: href },
      openGraph: {
        url: href,
        title,
        description: found.group.phrase,
        images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: title }],
      },
    });
  },
  component: () => null,
});
