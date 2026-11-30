import { groupMetadata } from "@/app/(main)/_browse/browse";
import { BrowsePage } from "@/app/(main)/_browse/browse-page";

export const metadata = groupMetadata("sections");

export default function Page() {
  return <BrowsePage group="sections" />;
}
