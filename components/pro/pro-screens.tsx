"use client";

import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { whenIdle } from "@/lib/idle";
import { ProLive } from "./pro-live";

type Screen = {
  /** The component, as `<category>/<name>`. */
  id: string;
  /** Width, in the steps set by --pro-step. Keep both rows' totals close. */
  span: number;
  /** Completes "<name> on ...". */
  use: string;
  content: ReactNode;
};

/**
 * Every Pro background inside a screen it suits, in two rows. The words are sample content: they show
 * the job, so assistive technology gets the caption instead.
 */
const rows: Screen[][] = [
  [
    {
      id: "background/reeded-glass",
      span: 7,
      use: "a sign-in page",
      content: (
        <div className="pro-screen-panel">
          <p className="pro-screen-title">Welcome back</p>
          <span className="pro-screen-field">ana@northline.app</span>
          <span className="pro-screen-field">••••••••••</span>
          <span className="pro-screen-button">Sign in</span>
        </div>
      ),
    },
    {
      id: "background/rain-window",
      span: 4,
      use: "a weather app",
      content: (
        <div className="pro-screen-center">
          <p>Lisbon</p>
          <p className="pro-screen-number">14°</p>
          <p>Rain until six</p>
        </div>
      ),
    },
    {
      id: "background/pill-meter",
      span: 6,
      use: "a music player",
      content: (
        <div className="pro-screen-bottom pro-screen-track">
          <p className="pro-screen-title">Low Tide</p>
          <p>Nora Vale</p>
          <span className="pro-screen-progress" />
          <p className="pro-screen-split">
            <span>1:42</span>
            <span>3:58</span>
          </p>
        </div>
      ),
    },
    {
      id: "background/fin-ribbon",
      span: 4,
      use: "an order update",
      content: (
        <>
          <p className="pro-screen-title">Out for delivery</p>
          <p className="pro-screen-bottom pro-screen-end">
            Arrives by
            <br />
            <strong>2:40 pm</strong>
          </p>
        </>
      ),
    },
    {
      id: "background/ray-burst",
      span: 6,
      use: "an event ticket",
      content: (
        <>
          <p className="pro-screen-title">
            The
            <br />
            Late Set
          </p>
          <p className="pro-screen-bottom">
            Saturday 14 March, 22:00
            <br />
            Row C, seat 18
          </p>
        </>
      ),
    },
    {
      id: "background/nebula",
      span: 3,
      use: "a focus timer",
      content: (
        <div className="pro-screen-center">
          <p className="pro-screen-number pro-screen-number-long">24:10</p>
          <p>Deep work</p>
          <span className="pro-screen-button">Pause</span>
        </div>
      ),
    },
    {
      id: "background/warp-grid",
      span: 8,
      use: "a 404 page",
      content: (
        <>
          <div className="pro-screen-split">
            <p className="pro-screen-title">
              This page is
              <br />
              over the horizon
            </p>
            <p className="pro-screen-number">404</p>
          </div>
          <span className="pro-screen-button pro-screen-bottom">Back home</span>
        </>
      ),
    },
  ],
  [
    {
      id: "background/mercury",
      span: 5,
      use: "a voice assistant",
      content: (
        <div className="pro-screen-center">
          <p>Listening</p>
          <p className="pro-screen-title">
            Move my three
            <br />
            o’clock to Friday
          </p>
        </div>
      ),
    },
    {
      id: "background/horizon-glow",
      span: 4,
      use: "a countdown",
      content: (
        <>
          <p>Doors open in</p>
          <p className="pro-screen-number pro-screen-number-long">02:14:09</p>
        </>
      ),
    },
    {
      id: "background/aurora",
      span: 5,
      use: "a product home page",
      content: (
        <div className="pro-screen-bottom">
          <p className="pro-screen-title">
            Know when
            <br />
            to look up
          </p>
          <p className="pro-screen-copy">Clear-sky alerts for the exact spot you’re standing on.</p>
          <span className="pro-screen-button">Get alerts</span>
        </div>
      ),
    },
    {
      id: "background/lava-lake",
      span: 5,
      use: "a game over screen",
      content: (
        <div className="pro-screen-center">
          <p className="pro-screen-title">You lasted 4:12</p>
          <span className="pro-screen-button">Play again</span>
        </div>
      ),
    },
    {
      id: "background/light-columns",
      span: 4,
      use: "a team report",
      content: (
        <>
          <p>Reviews done</p>
          <p className="pro-screen-number pro-screen-number-long">128</p>
          <p className="pro-screen-bottom">
            31 more than
            <br />
            last week
          </p>
        </>
      ),
    },
    {
      id: "background/light-tunnel",
      span: 5,
      use: "a verification step",
      content: (
        <div className="pro-screen-center">
          <p className="pro-screen-title pro-screen-plate">Enter your code</p>
          <p className="pro-screen-code">
            <span>4</span>
            <span>0</span>
            <span>7</span>
            <span>2</span>
            <span />
            <span />
          </p>
        </div>
      ),
    },
    {
      id: "background/prism-light",
      span: 3,
      use: "a waitlist",
      content: (
        <div className="pro-screen-center">
          <p>You’re number</p>
          <p className="pro-screen-number pro-screen-number-long">212</p>
          <p>on the list</p>
        </div>
      ),
    },
    {
      id: "background/oil-film",
      span: 4,
      use: "an album cover",
      content: (
        <div className="pro-screen-center">
          <p className="pro-screen-title">Petrol Blue</p>
          <p>Kite Harbour</p>
        </div>
      ),
    },
    {
      id: "background/warp-streaks",
      span: 5,
      use: "release notes",
      content: (
        <div className="pro-screen-center">
          <p className="pro-screen-title">Version 4 is here</p>
          <p>Faster to open, and it works offline.</p>
          <span className="pro-screen-button">Read what changed</span>
        </div>
      ),
    },
  ],
];

const first = rows[0]?.[0]?.id;
const stills = import.meta.glob<string>("./stills/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});
const still = (id: string) => stills[`./stills/${id.split("/")[1]}.webp`];

type Item = { title: string; description: string; href: string };

/**
 * The list of Pro components. Every screen is a still picture; the component itself runs in one
 * screen at a time, the one under the pointer or, on touch, in the middle of the window.
 * Both rows scroll sideways together.
 */
export function ProScreens({ items }: { items: Item[] }) {
  const reducedMotion = usePrefersReducedMotion();
  const [live, setLive] = useState<string>();
  // The rows are out of the window: the chosen screen stops, and carries on when they return.
  const [away, setAway] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });
  const [settled, setSettled] = useState(false);
  const published = useMemo(
    () => new Map(items.map((item) => [item.href.replace("/docs/", ""), item])),
    [items],
  );

  // Pictures further along load once the page is quiet, so scrolling never meets an empty screen.
  useEffect(() => {
    let cancel = () => {};
    const start = () => {
      cancel = whenIdle(() => setSettled(true), 2000, 500);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      cancel();
    };
  }, []);

  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    const update = () => {
      const start = element.scrollLeft < 8;
      const end = element.scrollLeft > element.scrollWidth - element.clientWidth - 8;
      setEnds((last) => (last.start === start && last.end === end ? last : { start, end }));
    };
    const observer = new ResizeObserver(update);
    observer.observe(element);
    element.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      element.removeEventListener("scroll", update);
    };
  }, []);

  const move = (direction: 1 | -1) => {
    const element = scroller.current;
    element?.scrollBy({
      left: direction * element.clientWidth * 0.75,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  };

  useEffect(() => {
    if (reducedMotion) {
      setLive(undefined);
      return;
    }
    const screens = document.querySelectorAll<HTMLElement>("[data-pro-screen]");
    if (window.matchMedia("(hover: hover)").matches) {
      // The first one starts by itself, once the page has loaded and gone quiet. Nothing runs while
      // the rows are out of the window.
      let cancel = () => {};
      const observer = new IntersectionObserver(([entry]) => {
        const visible = entry?.isIntersecting ?? false;
        setAway(!visible);
        if (visible) setLive((current) => current ?? first);
      });
      const start = () => {
        cancel = whenIdle(() => scroller.current && observer.observe(scroller.current), 2000, 500);
      };
      if (document.readyState === "complete") start();
      else window.addEventListener("load", start, { once: true });
      return () => {
        window.removeEventListener("load", start);
        cancel();
        observer.disconnect();
      };
    }
    const inBand = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = (entry.target as HTMLElement).dataset.proScreen ?? "";
          if (entry.isIntersecting) inBand.add(id);
          else inBand.delete(id);
        }
        // Keep the running one while it is in the band; run none once the list has left it.
        setLive((current) => (current && inBand.has(current) ? current : [...inBand].at(-1)));
      },
      // A band taller than the gap between the rows, so one screen is always in it.
      { rootMargin: "-40% -49%" },
    );
    for (const screen of screens) observer.observe(screen);
    return () => observer.disconnect();
  }, [reducedMotion]);

  const known = new Set(rows.flat().map((screen) => screen.id));
  const others = items.filter((item) => !known.has(item.href.replace("/docs/", "")));

  return (
    <>
      <div className="pro-screens-head">
        <h2 id="in-pro-today">In Pro today</h2>
        <div className="pro-screens-arrows">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Scroll back"
            aria-disabled={ends.start}
            onClick={() => move(-1)}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Scroll forward"
            aria-disabled={ends.end}
            onClick={() => move(1)}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div ref={scroller} className="pro-screens">
        <div className="pro-screens-rows">
          {rows.map((row) => (
            <div key={row[0]?.id} className="pro-screens-row">
              {row.map(({ id, span, use, content }, index) => {
                const item = published.get(id);
                if (!item) return null;
                return (
                  <figure
                    key={id}
                    className="pro-screen"
                    onFocus={() => {
                      if (!reducedMotion) setLive(id);
                    }}
                    style={{ "--span": span } as CSSProperties}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse" && !reducedMotion) setLive(id);
                    }}
                  >
                    <div className="pro-screen-frame" data-pro-screen={id}>
                      <img
                        src={still(id)}
                        alt=""
                        width={720}
                        height={576}
                        decoding="async"
                        loading={settled || index < 2 ? "eager" : "lazy"}
                      />
                      <ProLive id={id} on={live === id && !away} />
                      <div className="pro-screen-content" aria-hidden="true">
                        {content}
                      </div>
                    </div>
                    <figcaption>
                      <Link to={item.href}>{item.title}</Link> on {use}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {others.length > 0 && (
        <ul className="pro-screens-more">
          {others.map((item) => (
            <li key={item.href}>
              <Link to={item.href}>{item.title}</Link> {item.description}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
