"use client";

import { type RefObject, useEffect, useState } from "react";

import { useInView } from "@/hooks/use-in-view";
import type { GoldReply, GoldRequest } from "./gold.worker";

export type Gold = {
  setLight: (x: number, y: number) => void;
  setTurn: (radians: number) => void;
  /** Drawing is slow on this device, so the gold should hold still. */
  slow: boolean;
};

/**
 * Fills `host` with gold. A worker shapes and draws it, so the page stays free, and starts once the
 * ad is near the screen. The ad stays hidden while `state` is "loading", then fades in finished: as
 * `gold`, or as `flat` where a worker can't draw with WebGL or fails.
 */
export function useGold(
  host: RefObject<HTMLElement | null>,
  kind: "plate" | "coin",
  price: string,
) {
  const near = useInView(host, { margin: "200px", once: true });
  const [gold, setGold] = useState<Gold>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const box = host.current;
    if (!near || !box) return;
    // A canvas can be handed to a worker only once, so each run brings its own.
    const canvas = document.createElement("canvas");
    if (!("transferControlToOffscreen" in canvas) || typeof Worker === "undefined") {
      setFailed(true);
      return;
    }
    const size = () => {
      const density = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      const width = Math.round(box.clientWidth * density);
      const height = Math.round(box.clientHeight * density);
      return { width, height, density };
    };
    let last = size();
    const fail = () => {
      setGold(undefined);
      setFailed(true);
    };
    const worker = new Worker(new URL("./gold.worker.ts", import.meta.url), { type: "module" });
    const send = (request: GoldRequest, transfer: Transferable[] = []) =>
      worker.postMessage(request, transfer);
    worker.onerror = fail;
    worker.onmessage = ({ data }: MessageEvent<GoldReply>) => {
      if (data.type === "failed") return fail();
      setGold({
        setLight: (x, y) => send({ type: "light", x, y }),
        setTurn: (radians) => send({ type: "turn", radians }),
        slow: data.slow,
      });
    };
    box.append(canvas);
    const offscreen = canvas.transferControlToOffscreen();
    send({ type: "start", canvas: offscreen, kind, price, ...last }, [offscreen]);
    const observer = new ResizeObserver(() => {
      const next = size();
      if (!next.width || !next.height) return;
      if (next.width === last.width && next.height === last.height) return;
      last = next;
      send({ type: "size", ...next });
    });
    observer.observe(box);
    return () => {
      observer.disconnect();
      worker.terminate();
      canvas.remove();
      setGold(undefined);
    };
  }, [near, host, kind, price]);
  const state = gold ? "gold" : failed ? "flat" : "loading";
  return { gold, state } as const;
}
