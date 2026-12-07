import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, PageHeaderDescription, PageHeaderHeading } from "@/components/page-header";
import { createPageMetadata } from "@/lib/metadata";
import { metadataToHead } from "../../lib/metadata-to-head";

const head = metadataToHead(
  createPageMetadata({
    title: "Inspiration | Animata",
    description:
      "Sources and inspiration behind Animata's animated React components — beautifully designed UI patterns you can copy into your apps.",
    path: "/credits",
    keywords: ["design inspiration", "UI references", "component sources"],
  }),
);

export const Route = createFileRoute("/_main/credits")({
  head: () => head,
  component: () => (
    <div className="container relative">
      <PageHeader>
        <PageHeaderHeading>Inspiration</PageHeaderHeading>
        <PageHeaderDescription>
          Beautifully designed components that you can copy and paste into your apps. Accessible.
          Customizable. Open Source.
        </PageHeaderDescription>
      </PageHeader>
    </div>
  ),
});
