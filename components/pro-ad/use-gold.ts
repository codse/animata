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

/** How long the worker may take to start, in ms, before the ad settles for flat gold. */
const START_LIMIT = 15_000;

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
    let worker: Worker | undefined;
    let observer: ResizeObserver | undefined;
    let deadline: number | undefined;
    const stop = () => {
      window.clearTimeout(deadline);
      observer?.disconnect();
      worker?.terminate();
      canvas.remove();
      setGold(undefined);
    };
    const fail = () => {
      stop();
      setFailed(true);
    };
    const send = (request: GoldRequest, transfer: Transferable[] = []) =>
      worker?.postMessage(request, transfer);
    const size = () => {
      const density = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
      const width = Math.round(box.clientWidth * density);
      const height = Math.round(box.clientHeight * density);
      return { width, height, density };
    };
    setFailed(false);
    // Browsers that can't hand a canvas to a worker throw here, and get the flat version.
    try {
      const offscreen = canvas.transferControlToOffscreen();
      worker = new Worker(new URL("./gold.worker.ts", import.meta.url), { type: "module" });
      worker.onerror = fail;
      worker.onmessage = ({ data }: MessageEvent<GoldReply>) => {
        if (data.type === "failed") return fail();
        window.clearTimeout(deadline);
        setGold({
          setLight: (x, y) => send({ type: "light", x, y }),
          setTurn: (radians) => send({ type: "turn", radians }),
          slow: data.slow,
        });
      };
      box.append(canvas);
      let last: ReturnType<typeof size> | undefined;
      // Starts with the first real size: the slot can be hidden at this width.
      observer = new ResizeObserver(() => {
        const next = size();
        if (!next.width || !next.height) return;
        if (next.width === last?.width && next.height === last.height) return;
        if (last) send({ type: "size", ...next });
        else {
          deadline = window.setTimeout(fail, START_LIMIT);
          send({ type: "start", canvas: offscreen, kind, price, ...next }, [offscreen]);
        }
        last = next;
      });
      observer.observe(box);
    } catch {
      fail();
    }
    return stop;
  }, [near, host, kind, price]);
  const state = gold ? "gold" : failed ? "flat" : "loading";
  return { gold, state } as const;
}
