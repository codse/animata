import { ExternalLinkIcon } from "@radix-ui/react-icons";
import Link from "next/link";
import { badgeVariants } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

type PageLinks = { doc?: string; api?: string } | null;

/** The Docs and API Reference badges a page's front matter can name. */
export function PageLinks({ links }: { links: PageLinks }) {
  if (!links) return null;
  return (
    <div className="flex items-center space-x-2 pt-4">
      {links.doc && (
        <Link
          href={links.doc}
          target="_blank"
          rel="noreferrer"
          className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}
        >
          Docs
          <ExternalLinkIcon className="h-3 w-3" />
        </Link>
      )}
      {links.api && (
        <Link
          href={links.api}
          target="_blank"
          rel="noreferrer"
          className={cn(badgeVariants({ variant: "secondary" }), "gap-1")}
        >
          API Reference
          <ExternalLinkIcon className="h-3 w-3" />
        </Link>
      )}
    </div>
  );
}

/** "Edit this page on GitHub", for sites that publish their repository. */
export function EditOnGitHub({ filePath }: { filePath: string }) {
  if (!siteConfig.repo) return null;
  return (
    <div className="my-3 text-right">
      <Link
        href={`${siteConfig.repo.url}/edit/${siteConfig.repo.branch}/${filePath}`}
        target="_blank"
        rel="noreferrer"
        className="text-sm text-secondary-foreground underline"
      >
        Edit this page on GitHub
      </Link>
    </div>
  );
}
