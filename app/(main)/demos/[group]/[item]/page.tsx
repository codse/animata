import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DEMO_GROUPS, findItem, libraryDemoHref } from "@/app/demo/demos";
import { siteConfig } from "@/config/site";

export const dynamicParams = false;

export function generateStaticParams() {
  return DEMO_GROUPS.flatMap((group) =>
    group.items.map((item) => ({ group: group.slug, item: item.slug })),
  );
}

interface PageProps {
  params: Promise<{ group: string; item: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { group, item } = await params;
  const found = findItem(group, item);
  if (!found) return {};
  const title = `${found.group.label} demo: ${found.item.label}`;
  return {
    title,
    description: found.group.phrase,
    // Demos show components in a full page; the component docs are the pages to index.
    robots: { index: false, follow: true },
    alternates: { canonical: libraryDemoHref(found.group, found.item) },
    // A child openGraph replaces the layout's, so keep its title, description, and image.
    openGraph: {
      url: libraryDemoHref(found.group, found.item),
      title,
      description: found.group.phrase,
      images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: title }],
    },
  };
}

/** The frame lives in the demos layout, so moving between demos never reloads it. */
export default async function LibraryDemoPage({ params }: PageProps) {
  const { group, item } = await params;
  if (!findItem(group, item)) notFound();
  return null;
}
