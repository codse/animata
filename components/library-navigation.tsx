"use client";

import {
  BookOpen,
  ChevronRight,
  FileClock,
  Github,
  Grid2X2,
  Handshake,
  House,
  Menu,
  Package,
  PanelLeft,
  Search,
  Spline,
  Wrench,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { DEMO_GROUPS, libraryDemoHref } from "@/app/demo/demos";
import { CommandMenu } from "@/components/command-menu";
import { useGalleryFilters } from "@/components/gallery-filters";
import { GitHubStarLink } from "@/components/github-star-link";
import { Icons } from "@/components/icons";
import { LegalLinks } from "@/components/legal-page";
import { LibraryBrowseLink as Link, useShellPathname } from "@/components/library-transitions";
import { ModeToggle } from "@/components/mode-toggle";
import { ProBadge } from "@/components/pro-badge";
import { SidebarPreview } from "@/components/sidebar-preview";
import * as Dialog from "@/components/ui/lazy-dialog";
import { type SidebarLinkIcon, siteConfig } from "@/config/site";
import { useMounted } from "@/hooks/use-mounted";
import { brandLabelClassName } from "@/lib/brand-label";
import {
  browseViews,
  componentGroups,
  type LibraryCollection,
  type LibrarySection,
} from "@/lib/component-taxonomy";
import { toggleSidebar, useSidebarCollapsed } from "@/lib/sidebar-state";
import { cn } from "@/lib/utils";
import { isNewSince, useNewSince } from "@/lib/visitor";

const mobileQuery = "(max-width: 767px)";

const sidebarIcons: Record<SidebarLinkIcon, typeof BookOpen> = {
  book: BookOpen,
  changelog: FileClock,
  easings: Spline,
  tools: Wrench,
  contribute: Handshake,
};
const SCROLL_TO_CURRENT = `(function(){var n=document.querySelector("#library-navigation .library-sidebar-nav");if(!n)return;var l=n.querySelectorAll('a[aria-current="page"]'),a=l[l.length-1];if(!a)return;var b=n.getBoundingClientRect(),c=a.getBoundingClientRect();if(c.top<b.top||c.bottom>b.bottom)n.scrollTop+=c.top-b.top-n.clientHeight/2})()`;

function subscribeToViewport(onChange: () => void) {
  const media = window.matchMedia(mobileQuery);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
function getMobileSnapshot() {
  return window.matchMedia(mobileQuery).matches;
}
function getServerSnapshot() {
  return false;
}

function SidebarCategory({
  id,
  category,
  pathname,
  selected,
  open,
  onToggle,
  newSince,
}: {
  id: string;
  category: LibrarySection;
  pathname: string;
  selected: boolean;
  open: boolean;
  onToggle: (open: boolean) => void;
  /** The New cutoff: components added after this day are marked new. */
  newSince: string | null;
}) {
  const hasNew = category.items.some((item) => isNewSince(item.date, newSince));
  // Where every component is Pro, one badge on the category says it for all of them.
  const allPro = category.items.length > 0 && category.items.every((item) => item.pro);
  return (
    <div className="sidebar-category" data-open={open || undefined}>
      <div className="sidebar-category-row">
        <button
          type="button"
          className="sidebar-disclosure"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`${open ? "Hide" : "Show"} ${category.title}`}
          onClick={() => onToggle(!open)}
        >
          <ChevronRight aria-hidden="true" />
        </button>
        <Link
          href={category.href}
          scroll={false}
          className="sidebar-link"
          aria-current={selected ? "page" : undefined}
          onClick={() => onToggle(true)}
        >
          {category.title}
          {hasNew && <span className="sidebar-new-dot" title="New since your last visit" />}
          <span className="sidebar-end">
            {allPro && <ProBadge className="sidebar-pro" quiet />}
            <span className="sidebar-count">{category.count}</span>
          </span>
        </Link>
      </div>
      <div className="sidebar-items" id={id} inert={!open}>
        <ul>
          {category.items.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="sidebar-item"
                data-story={item.story || undefined}
                aria-current={pathname === item.href ? "page" : undefined}
              >
                <span className="sidebar-item-text">{item.title}</span>
                {item.pro &&
                  (allPro ? (
                    <span className="sr-only">, Animata Pro</span>
                  ) : (
                    <ProBadge className="sidebar-pro" quiet />
                  ))}
                {!item.pro && isNewSince(item.date, newSince) && (
                  <span className="sidebar-new">
                    <span className="sr-only">, </span>New
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * The home page leads with its hero, so it trades the sidebar for one row across the top: the
 * wordmark, the library's groups in a pill at the center, and the tools on the right.
 */
function HomeBar() {
  return (
    <header className="home-bar">
      <div className="home-bar-inner">
        <Link
          href="/"
          aria-label={`${siteConfig.title} home`}
          className={cn("library-wordmark", brandLabelClassName)}
        >
          {siteConfig.name}
        </Link>
        <nav aria-label="Library" className="home-bar-links">
          {componentGroups.map((group) => (
            <Link key={group.slug} href={group.href}>
              {group.title}
            </Link>
          ))}
          <Link href="/docs/setup">Docs</Link>
        </nav>
        <div className="home-bar-tools">
          <div className="home-bar-search">
            <Search size={16} aria-hidden="true" />
            <CommandMenu />
          </div>
          <ModeToggle />
          <GitHubStarLink source="home_bar" className="home-bar-github">
            Star
          </GitHubStarLink>
        </div>
      </div>
    </header>
  );
}

export function LibraryNavigation({ collections }: { collections: LibraryCollection[] }) {
  // The selection moves on the click, before the next page arrives.
  const pathname = useShellPathname().replace(/\/$/, "") || "/";
  const mounted = useMounted();
  // Mounted on every page, so this also stamps the visit for next time.
  const newSince = useNewSince();
  const { collection: urlCollection, section: urlSection } = useGalleryFilters();
  // The static HTML has no query; highlight URL filters once hydrated.
  const collectionQuery = mounted ? urlCollection : "";
  const sectionQuery = mounted ? urlSection : "";
  const documentCollection = collections.find((group) =>
    group.sections.some((section) => section.items.some((item) => item.href === pathname)),
  );
  const documentSection = documentCollection?.sections.find((section) =>
    section.items.some((item) => item.href === pathname),
  );
  const legacyView = browseViews[pathname];
  const browsePage = pathname === "/" || pathname === "/components";
  const activeCollection =
    documentCollection?.slug ?? legacyView?.collection ?? (browsePage ? collectionQuery : "");
  const activeSection =
    documentSection?.slug ?? legacyView?.section ?? (browsePage ? sectionQuery : "");
  const isMobile = useSyncExternalStore(subscribeToViewport, getMobileSnapshot, getServerSnapshot);
  const [open, setOpen] = useState(false);
  const collapsed = useSidebarCollapsed();
  // A category opens while it holds the page or is selected; a chevron click overrides that.
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === "\\" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);
  const previousPath = useRef(`${pathname}:${activeCollection}:${activeSection}`);
  const navigationRef = useRef<HTMLElement>(null);
  // The drawer's list mounts after its portal does, so effects that need the element follow it.
  const [navigationElement, setNavigationElement] = useState<HTMLElement | null>(null);
  // One stable callback, so React attaches the list once instead of on every render.
  // The desktop list and the drawer's can both be mounted while the drawer animates out, so a list
  // that detaches clears the shared reference only if it still holds it.
  const attachNavigation = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    navigationRef.current = element;
    setNavigationElement(element);
    return () => {
      if (navigationRef.current === element) navigationRef.current = null;
      setNavigationElement((current) => (current === element ? null : current));
    };
  }, []);
  // The scrollbar's width where it takes room, so the list's right inset can give it back, and
  // which edges have more list behind them, so only those fade.
  useEffect(() => {
    const navigation = navigationElement;
    if (!navigation) return;
    const measure = () => {
      navigation.style.setProperty(
        "--sidebar-scrollbar",
        `${navigation.offsetWidth - navigation.clientWidth}px`,
      );
      navigation.toggleAttribute("data-fade-start", navigation.scrollTop > 1);
      navigation.toggleAttribute(
        "data-fade-end",
        navigation.scrollTop + navigation.clientHeight < navigation.scrollHeight - 1,
      );
    };
    measure();
    navigation.addEventListener("scroll", measure, { passive: true });
    // Opening a category grows a child, not the list's own box.
    const observer = new ResizeObserver(measure);
    observer.observe(navigation);
    for (const child of navigation.children) observer.observe(child);
    return () => {
      navigation.removeEventListener("scroll", measure);
      observer.disconnect();
    };
  }, [navigationElement]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: Remeasure the active link after route or filter selection changes.
  useEffect(() => {
    if (isMobile && !open) return;
    const navigation = navigationRef.current;
    const active = Array.from(navigation?.querySelectorAll('a[aria-current="page"]') ?? []).pop();
    if (!navigation || !active) return;
    const bounds = navigation.getBoundingClientRect();
    const activeBounds = active.getBoundingClientRect();
    if (activeBounds.top < bounds.top || activeBounds.bottom > bounds.bottom)
      navigation.scrollTop += activeBounds.top - bounds.top - navigation.clientHeight / 2;
  }, [pathname, activeCollection, activeSection, isMobile, open]);
  useEffect(() => {
    if (previousPath.current !== `${pathname}:${activeCollection}:${activeSection}`) {
      setOpen(false);
      previousPath.current = `${pathname}:${activeCollection}:${activeSection}`;
    }
  }, [pathname, activeCollection, activeSection]);
  useEffect(() => {
    if (!isMobile) setOpen(false);
  }, [isMobile]);
  // A phone has no hover to load pages ahead, so the open drawer loads the links in view, and
  // the ones scrolled or expanded into view, before a tap. Page data only: demos load on the tap.
  const router = useRouter();
  // biome-ignore lint/correctness/useExhaustiveDependencies: Re-observe when a category opens.
  useEffect(() => {
    if (!isMobile || !open || !navigationElement) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const href = (entry.target as HTMLAnchorElement).getAttribute("href");
          if (href?.startsWith("/")) router.prefetch(href);
          observer.unobserve(entry.target);
        }
      },
      { root: navigationElement },
    );
    for (const link of navigationElement.querySelectorAll(
      ".sidebar-items:not([inert]) a, .sidebar-link",
    ))
      observer.observe(link);
    return () => observer.disconnect();
  }, [isMobile, open, navigationElement, router, openSections]);
  // One selected row at a time: a selected category takes over from the top-level link.
  const componentsActive = pathname === "/components" && !activeSection;
  const navigation = (
    <>
      <div className="library-sidebar-brand">
        {/* The drawer shows the mark, like the phone bar; the desktop sidebar keeps the wordmark. */}
        {isMobile ? (
          <Link href="/" aria-label={`${siteConfig.title} home`} className="library-drawer-logo">
            <Icons.logo aria-hidden="true" />
          </Link>
        ) : (
          <Link
            href="/"
            aria-label={`${siteConfig.title} home`}
            className={cn("library-wordmark", brandLabelClassName)}
          >
            {siteConfig.name}
          </Link>
        )}
        {isMobile ? (
          <Dialog.Close className="sidebar-dismiss" aria-label="Close navigation">
            <X size={20} />
          </Dialog.Close>
        ) : (
          <button
            type="button"
            className="sidebar-toggle"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            aria-controls="library-navigation"
            title={`${collapsed ? "Expand" : "Collapse"} sidebar (⌘\\)`}
            onClick={toggleSidebar}
          >
            <PanelLeft size={16} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="sidebar-search">
        <Search size={16} aria-hidden="true" />
        <CommandMenu />
      </div>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Native links support keyboard activation. */}
      <nav
        ref={attachNavigation}
        aria-label="Library navigation"
        className="library-sidebar-nav"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
      >
        <h2 className="sidebar-section-label">Browse</h2>
        <div className="sidebar-primary">
          <Link
            href="/"
            className="sidebar-link"
            aria-current={pathname === "/" ? "page" : undefined}
          >
            <House aria-hidden="true" />
            Home
          </Link>
          <Link
            href="/components"
            className="sidebar-link"
            aria-current={componentsActive ? "page" : undefined}
          >
            <Grid2X2 aria-hidden="true" />
            Components
          </Link>
          <Link
            href="/pro"
            className="sidebar-link"
            aria-current={pathname === "/pro" || pathname === "/pro/all" ? "page" : undefined}
          >
            <Package aria-hidden="true" />
            Pro
          </Link>
        </div>
        {collections.map((group) => (
          <div key={group.slug} className="sidebar-primary">
            {/* A plain label: Browse > Components already opens the whole gallery. */}
            <h2 className="sidebar-section-label">{group.title}</h2>
            {group.sections.map((category) => {
              const key = `${group.slug}/${category.slug}`;
              const holdsPage = category.items.some((item) => item.href === pathname);
              // On a component page the component row takes the selection, not its category.
              const selected =
                !holdsPage && activeCollection === group.slug && activeSection === category.slug;
              return (
                <SidebarCategory
                  key={key}
                  id={`sidebar-${key.replace("/", "-")}`}
                  category={category}
                  pathname={pathname}
                  selected={selected}
                  open={openSections[key] ?? (holdsPage || selected)}
                  onToggle={(open) => setOpenSections((sections) => ({ ...sections, [key]: open }))}
                  newSince={newSince}
                />
              );
            })}
          </div>
        ))}
        <div className="sidebar-primary">
          <h2 className="sidebar-section-label">Demos</h2>
          {DEMO_GROUPS.flatMap((group) =>
            group.items.map((item) => {
              const href = libraryDemoHref(group, item);
              return (
                <Link
                  key={href}
                  href={href}
                  className="sidebar-link"
                  aria-current={pathname === href ? "page" : undefined}
                >
                  <span className="sidebar-link-text">{item.label}</span>
                  <span className="sidebar-count">{group.label}</span>
                </Link>
              );
            }),
          )}
        </div>
      </nav>
      <div className="library-sidebar-bottom">
        <nav aria-label="Resources" className="sidebar-resources">
          <h2 className="sidebar-section-label">Resources</h2>
          {siteConfig.sidebarLinks.map(({ href, label, icon }) => {
            const Icon = sidebarIcons[icon];
            return (
              <Link
                key={href}
                href={href}
                className="sidebar-link"
                aria-current={pathname === href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                <Icon aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-colophon">
          {siteConfig.repo ? (
            <a className="sidebar-link" href={siteConfig.repo.url} target="_blank" rel="noreferrer">
              <Github aria-hidden="true" />
              GitHub
            </a>
          ) : null}
          <ModeToggle />
        </div>
        <LegalLinks
          className="sidebar-legal"
          current={pathname}
          onLinkClick={() => setOpen(false)}
        />
      </div>
    </>
  );
  return (
    <>
      {/* Only the phone bar and drawer sit inside the dialog: its root changes when the dialog code
          arrives, which remounts what is inside, so the desktop sidebar (and an open search) stay
          outside. */}
      <Dialog.Root open={open} onOpenChange={setOpen} eager={isMobile}>
        <header className="library-mobile-bar">
          <Link href="/" aria-label={`${siteConfig.title} home`} className="library-mobile-logo">
            <Icons.logo aria-hidden="true" />
          </Link>
          <Dialog.Trigger asChild>
            <button type="button" aria-label="Open navigation">
              <Menu size={20} />
            </button>
          </Dialog.Trigger>
        </header>
        {/* Radix keeps the drawer mounted until its CSS exit animation ends. */}
        {isMobile && (
          <Dialog.Portal>
            <Dialog.Overlay className="library-navigation-scrim" />
            <Dialog.Content asChild aria-describedby={undefined}>
              <aside
                id="library-navigation"
                className="library-shell library-sidebar library-sidebar-mobile"
              >
                <Dialog.Title className="sr-only">Component library navigation</Dialog.Title>
                {navigation}
              </aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </Dialog.Root>
      {/* Desktop only: phones use the menu bar and drawer, and a second search menu on the home
          page would also answer the shortcut there. */}
      {!isMobile &&
        (pathname === "/" ? (
          <HomeBar />
        ) : (
          <aside id="library-navigation" className="library-sidebar">
            {navigation}
            <SidebarPreview navigation={navigationElement} />
            {/* Brings the page's link into view as soon as the sidebar is parsed, so the list
                doesn't jump once the page hydrates. The effect above does the same afterwards. */}
            <script
              // biome-ignore lint/security/noDangerouslySetInnerHtml: static, first-party bootstrap.
              dangerouslySetInnerHTML={{ __html: SCROLL_TO_CURRENT }}
            />
          </aside>
        ))}
    </>
  );
}
