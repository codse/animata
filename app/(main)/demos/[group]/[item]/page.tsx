import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DEMO_GROUPS, findItem, itemHref } from "@/app/demo/demos";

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
  return {
    title: `${found.group.label} demo: ${found.item.label}`,
    description: found.group.phrase,
    alternates: { canonical: itemHref(found.group, found.item) },
  };
}

/** The frame lives in the demos layout, so moving between demos never reloads it. */
export default async function LibraryDemoPage({ params }: PageProps) {
  const { group, item } = await params;
  if (!findItem(group, item)) notFound();
  return null;
}
