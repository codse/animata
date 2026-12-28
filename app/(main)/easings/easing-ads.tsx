import { useLayoutEffect, useRef, useState } from "react";
import CarbonAds from "@/components/ads";
import { HouseAd } from "@/components/house-ad";
import { ProPlateAd } from "@/components/pro-ad";
import { useHasPro } from "@/hooks/use-has-pro";

/**
 * The Pro ad and the sponsor, at the bottom of the third column. CSS shows the column on wide pages
 * only, and the sponsor must be in view on load, so they load only where it shows.
 */
export function EasingAds() {
  const hasPro = useHasPro();
  const column = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  useLayoutEffect(() => {
    const element = column.current;
    if (!element) return;
    const check = () => setShown(element.offsetParent !== null);
    check();
    window.addEventListener("resize", check);
    const observer = new ResizeObserver(check);
    if (element.parentElement) observer.observe(element.parentElement);
    return () => {
      window.removeEventListener("resize", check);
      observer.disconnect();
    };
  }, []);
  return (
    <aside ref={column} className="easing-ads" aria-label={hasPro ? "Animata Pro" : "Sponsor"}>
      {shown && (
        <>
          <ProPlateAd placement="easings_pro" />
          <div className="workbench-sponsor">
            <CarbonAds
              placement="easings"
              format="classic"
              fallback={<HouseAd source="easings_house_ad" />}
            />
          </div>
        </>
      )}
    </aside>
  );
}
