import Code from "@/animata/loading/code";
import CookieBanner from "@/animata/loading/cookie-banner";
import List from "@/animata/loading/list";
import Receipt from "@/animata/loading/receipt";
import Report from "@/animata/loading/report";
import Marquee from "@/animata/motion/marquee";
import { ComponentCard } from "@/components/component-card";

export default function SkeletonSection() {
  return (
    <ComponentCard rounded={false} className="my-4" name="Skeleton" href="/components/loading">
      <Marquee className="pt-0" applyMask={false} reverse>
        <Receipt />
        <List />
        <CookieBanner />
        <Code />
        <Report />
      </Marquee>
    </ComponentCard>
  );
}
