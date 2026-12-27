import { getComponentLibrary } from "@/lib/component-library";
import { getPreviewMedia } from "@/lib/preview-media";

export type LatestComponent = {
  title: string;
  href: string;
  /** The day it was added (YYYY-MM-DD). */
  date: string;
  picture: { light: string; dark: string };
};

/** One more than a list shows, so a component's own page can leave itself out. */
const COUNT = 4;

/** The newest components that have a picture, newest first. */
export function getLatestComponents(): LatestComponent[] {
  return getComponentLibrary()
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    .flatMap(({ title, href, date, story }) => {
      const media = getPreviewMedia(story);
      if (!media) return [];
      return [
        {
          title,
          href,
          date,
          picture: { light: media.poster("light"), dark: media.poster("dark") },
        },
      ];
    })
    .slice(0, COUNT);
}
