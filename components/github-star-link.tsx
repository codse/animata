"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";

import { Icons } from "@/components/icons";
import { siteConfig } from "@/config/site";
import { trackEvent } from "@/lib/events";
import { withOutboundRef } from "@/lib/outbound-ref";
import { cn } from "@/lib/utils";

type GitHubStarLinkProps = Omit<ComponentPropsWithoutRef<"a">, "href" | "onClick"> & {
  source: string;
  children?: ReactNode;
  showIcon?: boolean;
  /** Runs after the click is tracked, e.g. to close the dialog that holds the link. */
  onClick?: () => void;
};

/** Shared star CTA — same label/destination, tracked for conversion. */
export function GitHubStarLink({
  source,
  className,
  children = "Star to follow releases",
  showIcon = true,
  onClick,
  ...props
}: GitHubStarLinkProps) {
  if (!siteConfig.repo) return null;
  return (
    <a
      href={withOutboundRef(siteConfig.repo.url)}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(className)}
      {...props}
      onClick={() => {
        trackEvent({ name: "github_star_click", properties: { source } });
        onClick?.();
      }}
    >
      {showIcon ? <Icons.gitHub className="size-4 shrink-0" /> : null}
      {children}
    </a>
  );
}
