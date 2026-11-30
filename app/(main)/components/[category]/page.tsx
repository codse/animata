import { type CategoryParams, categoryMetadata, categoryParams } from "@/app/(main)/_browse/browse";
import { BrowsePage } from "@/app/(main)/_browse/browse-page";

export const dynamicParams = false;

export function generateStaticParams() {
  return categoryParams("components");
}

export function generateMetadata({ params }: { params: CategoryParams }) {
  return categoryMetadata("components", params);
}

export default async function Page({ params }: { params: CategoryParams }) {
  return <BrowsePage group="components" category={(await params).category} />;
}
