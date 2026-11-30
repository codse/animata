import { type CategoryParams, categoryMetadata, categoryParams } from "@/app/(main)/_browse/browse";
import { BrowsePage } from "@/app/(main)/_browse/browse-page";

export const dynamicParams = false;

export function generateStaticParams() {
  return categoryParams("effects");
}

export function generateMetadata({ params }: { params: CategoryParams }) {
  return categoryMetadata("effects", params);
}

export default async function Page({ params }: { params: CategoryParams }) {
  return <BrowsePage group="effects" category={(await params).category} />;
}
