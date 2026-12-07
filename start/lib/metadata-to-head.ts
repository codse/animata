import type { Metadata } from "next";
import { siteConfig } from "@/config/site";

/**
 * The site's metadata helpers (lib/metadata.ts) return Next-style Metadata objects. This turns
 * one into the meta and link tags TanStack Start puts in <head>, with the same output Next gives:
 * the "%s | Animata" title template, canonical and alternate links, Open Graph, Twitter, robots.
 */
export type HeadTags = {
  meta: Array<Record<string, string>>;
  links: Array<Record<string, string>>;
};

const TITLE_TEMPLATE = "%s | Animata";

function resolveTitle(title: Metadata["title"]): string | undefined {
  if (!title) return undefined;
  if (typeof title === "string") return TITLE_TEMPLATE.replace("%s", title);
  if (typeof title === "object" && "absolute" in title && title.absolute) return title.absolute;
  if (typeof title === "object" && "default" in title && title.default) return title.default;
  return undefined;
}

function absolute(url: string | URL) {
  const value = String(url);
  // The site root is written without a trailing slash, as the Next build wrote it.
  const resolved = new URL(value, siteConfig.url);
  return resolved.pathname === "/" && !resolved.search ? resolved.origin : resolved.toString();
}

const list = <T>(value: T | T[] | undefined | null): T[] =>
  value == null ? [] : Array.isArray(value) ? value : [value];

export function metadataToHead(metadata: Metadata): HeadTags {
  const meta: HeadTags["meta"] = [];
  const links: HeadTags["links"] = [];

  const title = resolveTitle(metadata.title);
  if (title) meta.push({ title });
  if (metadata.description) meta.push({ name: "description", content: metadata.description });
  const keywords = list(metadata.keywords as string | string[] | undefined);
  if (keywords.length) meta.push({ name: "keywords", content: keywords.join(",") });

  const robots = metadata.robots;
  if (robots && typeof robots === "object") {
    const flags = [robots.index ? "index" : "noindex", robots.follow ? "follow" : "nofollow"];
    meta.push({ name: "robots", content: flags.join(", ") });
    const googleBot = robots.googleBot;
    if (googleBot && typeof googleBot === "object")
      meta.push({
        name: "googlebot",
        content: [
          googleBot.index ? "index" : "noindex",
          googleBot.follow ? "follow" : "nofollow",
        ].join(", "),
      });
  }

  const alternates = metadata.alternates;
  if (alternates?.canonical)
    links.push({ rel: "canonical", href: absolute(String(alternates.canonical)) });
  for (const [type, href] of Object.entries(alternates?.types ?? {}))
    if (href) links.push({ rel: "alternate", type, href: absolute(String(href)) });

  const og = metadata.openGraph;
  if (og) {
    if (og.title) meta.push({ property: "og:title", content: String(og.title) });
    if (og.description) meta.push({ property: "og:description", content: og.description });
    if (og.url) meta.push({ property: "og:url", content: absolute(og.url) });
    if (og.siteName) meta.push({ property: "og:site_name", content: og.siteName });
    if (og.locale) meta.push({ property: "og:locale", content: og.locale });
    if ("type" in og && og.type) meta.push({ property: "og:type", content: og.type });
    for (const image of list(og.images)) {
      const item = typeof image === "object" && !(image instanceof URL) ? image : { url: image };
      meta.push({ property: "og:image", content: absolute(item.url) });
      if ("width" in item && item.width)
        meta.push({ property: "og:image:width", content: String(item.width) });
      if ("height" in item && item.height)
        meta.push({ property: "og:image:height", content: String(item.height) });
      if ("alt" in item && item.alt) meta.push({ property: "og:image:alt", content: item.alt });
    }
  }

  const twitter = metadata.twitter;
  if (twitter) {
    if ("card" in twitter && twitter.card)
      meta.push({ name: "twitter:card", content: twitter.card });
    if (twitter.site) meta.push({ name: "twitter:site", content: twitter.site });
    if (twitter.creator) meta.push({ name: "twitter:creator", content: twitter.creator });
    if (twitter.title) meta.push({ name: "twitter:title", content: String(twitter.title) });
    if (twitter.description)
      meta.push({ name: "twitter:description", content: twitter.description });
    for (const image of list(twitter.images)) {
      const url = typeof image === "object" && !(image instanceof URL) ? image.url : image;
      meta.push({ name: "twitter:image", content: absolute(url) });
    }
  }

  return { meta, links };
}
