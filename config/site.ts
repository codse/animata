import type { SidebarNavItem } from "@/types";

/**
 * Everything that names or links this site, in one place: the wordmark, the brand in page titles,
 * the repository behind "Edit on GitHub", the sidebar's utility links, and any extra docs sections.
 * A site built from this codebase changes this file and the home page and sitemap files in
 * `config/` instead of the shell.
 */
export const siteConfig = {
  /** Lowercase wordmark shown in the header, sidebar and footer. */
  name: "animata",
  /** Brand name used in page titles, structured data and labels such as "Animata home". */
  title: "Animata",
  url: "https://animata.design",
  /** Sign in, Pro checkout and Pro tokens. */
  accountUrl: "https://account.animata.design",
  ogImage: "https://assets.animata.design/og/site.v2.da32bee865956c69.png",
  description: "Ship stunning UI faster with ready-made React components.",
  links: {
    twitter: "https://twitter.com/animatadesign",
    github: "https://github.com/codse/animata",
  },
  /**
   * Public repository behind the site. It drives "Edit this page on GitHub", the GitHub buttons and
   * star prompts, the contributors line and the source links on demos. Set it to `null` for a site
   * whose source is not public: every GitHub link and star prompt is then left out.
   */
  repo: {
    url: "https://github.com/codse/animata",
    branch: "main",
  } as SiteRepo | null,
  /** Utility links under the sidebar's library list. `icon` names a key in `sidebarIcons`. */
  sidebarLinks: [
    { href: "/docs/setup", label: "Getting started", icon: "book" },
    { href: "/docs/changelog", label: "Changelog", icon: "changelog" },
    { href: "/easings", label: "Easings", icon: "easings" },
    { href: "/resources", label: "Tools & resources", icon: "tools" },
    { href: "/docs/contributing", label: "Contribute", icon: "contribute" },
  ] satisfies SidebarLink[],
  docs: {
    /** Extra docs sections. They always show, sorted with the categories after Getting Started and Contributing. */
    extraSections: [] as SidebarNavItem[],
    /**
     * Docs sections to leave out, by title. A hidden section is also left out of search, the footer,
     * the component listings and the sitemap's category pages, since they all read the same list.
     * Its doc pages still build and stay in the sitemap.
     */
    hiddenSections: [] as string[],
  },
};

export type SiteRepo = {
  url: string;
  branch: string;
};

export type SidebarLinkIcon = "book" | "changelog" | "easings" | "tools" | "contribute";

export type SidebarLink = {
  href: string;
  label: string;
  icon: SidebarLinkIcon;
};

export type SiteConfig = typeof siteConfig;
