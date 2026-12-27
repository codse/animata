"use client";

import { ArrowUpRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { type RefObject, useEffect, useRef, useState } from "react";

import { LibraryLink } from "@/components/library-transitions";
import { proOffer } from "@/config/legal";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { useSponsorMetrics } from "@/hooks/use-sponsor-metrics";
import { launchToday, proLaunch } from "@/lib/pro-launch";
import { cn } from "@/lib/utils";
import type { GoldSurface } from "./gold";
import { useGold } from "./use-gold";
import "./pro-ad.css";

/**
 * What Pro costs today. Pages are prerendered, so it follows the clock once mounted, and keeps
 * following it: the plate stays mounted from one component page to the next.
 */
function useProPrice() {
  const [price, setPrice] = useState(proOffer.price);
  useEffect(() => {
    const update = () => {
      const { phase } = proLaunch(proOffer.checkoutOpened, launchToday());
      setPrice(phase === "after" ? proOffer.regularPrice : proOffer.price);
    };
    update();
    const timer = window.setInterval(update, 60_000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return price;
}

/**
 * Reports views and clicks beside the other sponsor slots. The slot is the marker's parent. An ad
 * that is not `ready` is still hidden, so it can't count as seen.
 */
function ProAdMetrics({ placement, ready }: { placement: string; ready: boolean }) {
  const marker = useRef<HTMLSpanElement>(null);
  const path = usePathname();
  useSponsorMetrics(marker, { placement, format: "pro", path }, ready ? "pro" : "pending");
  return <span ref={marker} hidden />;
}

/** The light crosses the plate as the page scrolls and the pointer moves, while it is on screen. */
function useMovingLight(
  plate: RefObject<HTMLCanvasElement | null>,
  surface: GoldSurface | undefined,
  still: boolean,
) {
  useEffect(() => {
    const element = plate.current;
    if (!surface || !element || still) return;
    const pointer = { x: 0, y: 0 };
    const clamp = (value: number) => Math.max(-1, Math.min(1, value / 500));
    const update = () => {
      const { top, height } = element.getBoundingClientRect();
      const scrolled = (top + height / 2) / window.innerHeight - 0.5;
      surface.setLight(pointer.x * 0.34, scrolled * 0.75 - pointer.y * 0.22);
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = element.getBoundingClientRect();
      pointer.x = clamp(event.clientX - box.left - box.width / 2);
      pointer.y = clamp(event.clientY - box.top - box.height / 2);
      update();
    };
    const stop = () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("pointermove", move);
    };
    const observer = new IntersectionObserver(([entry]) => {
      stop();
      if (!entry?.isIntersecting) return;
      update();
      window.addEventListener("scroll", update, { passive: true });
      window.addEventListener("pointermove", move, { passive: true });
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      stop();
    };
  }, [plate, surface, still]);
}

/** A plate of brushed gold for the slot above the sponsor on component pages. */
export function ProPlateAd({ placement, className }: { placement: string; className?: string }) {
  const price = useProPrice();
  const still = usePrefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { surface, state } = useGold(canvas, "plate", price);
  useMovingLight(canvas, surface, still);
  return (
    <div className={cn("pro-plate-slot", className)}>
      <LibraryLink
        href="/pro"
        className="pro-ad pro-plate"
        data-state={state}
        inert={state === "loading"}
        aria-label={`Animata Pro: every Pro component, bought once, ${price}`}
      >
        <canvas ref={canvas} />
        {state === "flat" && <span className="pro-plate-name">Pro</span>}
        <span className="pro-plate-copy">
          <span>
            Every Pro component,
            <br />
            bought once
          </span>
          <strong>{price}</strong>
        </span>
      </LibraryLink>
      <ProAdMetrics placement={placement} ready={state !== "loading"} />
    </div>
  );
}

/** Turned a little to the side, so the rim shows. */
const MARK_SIDE = 0.3;
const PRICE_SIDE = MARK_SIDE + Math.PI;

/**
 * Turns the coin like something with weight: a spring toward `target`, started again from
 * wherever it is. It turns in once when it first comes on screen.
 */
function useCoinTurn(surface: GoldSurface | undefined, target: number, still: boolean) {
  const state = useRef({ turn: MARK_SIDE - Math.PI * 2, speed: 0 });
  useEffect(() => {
    if (!surface) return;
    const coin = state.current;
    if (still) {
      coin.turn = target;
      coin.speed = 0;
      surface.setTurn(target);
      return;
    }
    let frame = 0;
    let last: number | undefined;
    const step = (now: number) => {
      const seconds = Math.min(0.032, (now - (last ?? now - 16)) / 1000);
      last = now;
      coin.speed += ((target - coin.turn) * 22 - coin.speed * 6.4) * seconds;
      coin.turn += coin.speed * seconds;
      const settled = Math.abs(target - coin.turn) < 0.004 && Math.abs(coin.speed) < 0.02;
      if (settled) coin.turn = target;
      else frame = requestAnimationFrame(step);
      surface.setTurn(coin.turn);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [surface, target, still]);
}

/** The gallery's Pro tile: Pro costs one coin, once. The mark is on one side, the price on the other. */
export function ProCoinTile() {
  const price = useProPrice();
  const still = usePrefersReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { surface, state } = useGold(canvas, "coin", price);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  // Without a pointer to turn it, or with motion reduced, the coin rests on its price.
  const [canHover, setCanHover] = useState(true);
  useEffect(() => {
    const query = window.matchMedia("(hover: hover)");
    const update = () => setCanHover(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const showPrice = hovered || focused || still || !canHover;
  useCoinTurn(surface, showPrice ? PRICE_SIDE : MARK_SIDE, still);
  return (
    <li className="collection-item pro-coin-tile">
      <LibraryLink
        href="/pro"
        className="collection-example pro-ad"
        aria-label={`Animata Pro: every Pro component for one payment of ${price}`}
        onPointerEnter={(event) => setHovered(event.pointerType === "mouse")}
        onPointerLeave={() => setHovered(false)}
        onFocus={(event) => setFocused(event.currentTarget.matches(":focus-visible"))}
        onBlur={() => setFocused(false)}
      >
        <span className="collection-caption">
          <span className="collection-tab">
            <span className="pro-coin-title">Animata Pro</span>
          </span>
          <span className="collection-go">
            <ArrowUpRight size={12} />
          </span>
        </span>
        <span className="collection-stage">
          <span className="pro-coin" data-state={state}>
            <canvas ref={canvas} />
            {state === "flat" && <span className="pro-coin-flat">{price}</span>}
          </span>
          <span className="pro-coin-copy">
            Every Pro component,
            <br />
            for one coin, once
          </span>
        </span>
      </LibraryLink>
      <ProAdMetrics placement="gallery_pro" ready={state !== "loading"} />
    </li>
  );
}
