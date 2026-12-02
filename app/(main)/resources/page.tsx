import { ResourcesShell } from "@/components/resources/resources-shell";
import { createPageMetadata } from "@/lib/metadata";

export const metadata = createPageMetadata({
  title: "Resources",
  description: "Galleries and tools we use while building Animata.",
  path: "/resources",
});

export default function ResourcesPage() {
  return <ResourcesShell />;
}
