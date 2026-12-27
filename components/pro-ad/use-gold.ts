"use client";

import { type RefObject, useEffect, useState } from "react";

import { useInView } from "@/hooks/use-in-view";
import { whenIdle } from "@/lib/idle";
import type { GoldSurface } from "./gold";

type Gold = typeof import("./gold");

/**
 * Draws gold into `canvas`, which fills its parent. The renderer loads once the ad is near the
 * screen. The ad stays hidden while `state` is "loading", then fades in finished: as `gold`, or as
 * `flat` where WebGL is missing, lost or fails to load.
 */
export function useGold(
  canvas: RefObject<HTMLCanvasElement | null>,
  kind: "plate" | "coin",
  price: string,
) {
  const near = useInView(canvas, { margin: "200px", once: true });
  const [surface, setSurface] = useState<GoldSurface>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = canvas.current;
    const box = element?.parentElement;
    if (!near || !element || !box) return;
    let gold: Gold | undefined;
    let made: GoldSurface | undefined;
    let last = "";
    const fit = () => {
      const { clientWidth, clientHeight } = box;
      if (!gold || !made || !clientWidth || !clientHeight) return;
      const density = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      const width = Math.round(clientWidth * density);
      const height = Math.round(clientHeight * density);
      if (last === `${width} ${height}`) return;
      last = `${width} ${height}`;
      made.resize(
        width,
        height,
        density,
        kind === "plate"
          ? gold.plateRelief(width, height, density)
          : gold.coinRelief(Math.min(width, height, 320), price),
      );
    };
    const observer = new ResizeObserver(fit);
    const fail = () => {
      setSurface(undefined);
      setFailed(true);
    };
    element.addEventListener("webglcontextlost", fail);
    let live = true;
    const cancel = whenIdle(() => {
      import("./gold")
        .then(async (module) => {
          await module.loadGoldFont();
          if (!live) return;
          gold = module;
          made = gold.createGold(element, kind);
          if (!made) return fail();
          fit();
          observer.observe(box);
          setSurface(made);
        })
        .catch(() => live && fail());
    }, 300);
    return () => {
      live = false;
      cancel();
      observer.disconnect();
      element.removeEventListener("webglcontextlost", fail);
      made?.dispose();
      setSurface(undefined);
    };
  }, [near, canvas, kind, price]);
  const state = surface ? "gold" : failed ? "flat" : "loading";
  return { surface, state } as const;
}
