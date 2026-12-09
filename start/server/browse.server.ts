import { notFound } from "@tanstack/react-router";
import { categoryMetadata, categoryParams, groupMetadata } from "@/app/(main)/_browse/browse";
import type { ComponentGroupSlug } from "@/lib/component-taxonomy";
import { metadataToHead } from "../lib/metadata-to-head";

export async function loadBrowseHead(group: ComponentGroupSlug, category?: string) {
  if (category === undefined) return metadataToHead(groupMetadata(group));
  if (!categoryParams(group).some((item) => item.category === category)) throw notFound();
  return metadataToHead(await categoryMetadata(group, Promise.resolve({ category })));
}
