import Link from "next/link";

import { ResourceGrid } from "@/components/resources/resource-grid";
import { siteConfig } from "@/config/site";
import { withOutboundRef } from "@/lib/outbound-ref";
import {
  getResources,
  RESOURCES_CLOSING,
  RESOURCES_DISCLAIMER,
  RESOURCES_INTRO,
} from "@/lib/resources";

export function ResourcesShell() {
  const resources = getResources();

  return (
    <main id="main-content" className="w-full px-(--page-inset) pb-8 pt-4">
      <header className="max-w-2xl">
        <h1 className="font-(family-name:--font-display) text-3xl tracking-[-0.02em] text-foreground md:text-4xl lg:text-5xl">
          Resources
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-[hsl(var(--text-secondary))] md:text-base">
          {RESOURCES_INTRO}
        </p>
      </header>

      <ResourceGrid resources={resources} />

      <footer className="mt-14 max-w-2xl sm:mt-16">
        <p className="text-sm leading-relaxed text-[hsl(var(--text-secondary))]">
          {RESOURCES_CLOSING}
        </p>
        {siteConfig.repo ? (
          <p className="mt-4">
            <Link
              href={withOutboundRef(`${siteConfig.repo.url}/issues/new`)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-foreground underline decoration-foreground/20 underline-offset-4 hover:decoration-foreground/50"
            >
              Suggest it on GitHub
            </Link>
          </p>
        ) : null}
        <p className="mt-8 text-xs leading-relaxed text-muted-foreground">{RESOURCES_DISCLAIMER}</p>
      </footer>
    </main>
  );
}
