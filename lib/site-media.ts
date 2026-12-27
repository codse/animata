import manifest from "./site-media.json";

export type SiteMediaName = keyof typeof manifest;

export const isSiteMedia = (name: string): name is SiteMediaName => Object.hasOwn(manifest, name);

/**
 * The address of a picture or loop that a page of the site uses. The files are in storage, not in
 * this repository: `pnpm media:upload` puts them there and lists them in site-media.json.
 */
export function siteMedia(name: SiteMediaName) {
  const dot = name.lastIndexOf(".");
  return `https://assets.animata.design/${name.slice(0, dot)}.${manifest[name]}${name.slice(dot)}`;
}
