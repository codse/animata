"use client";

import { useEffect, useRef } from "react";
import { proInProgress } from "@/config/pro";
import { useInView } from "@/hooks/use-in-view";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";

const media = import.meta.glob<string>("./progress/*.{webp,mp4}", {
  eager: true,
  query: "?url",
  import: "default",
});

/** Components still being made: recordings of working prototypes, kept apart from what Pro has. */
export function ProProgress() {
  return (
    <ul className="pro-progress">
      {proInProgress.map(({ id, name, description }) => (
        <li key={id}>
          <div className="pro-progress-frame" aria-hidden="true">
            <Loop id={id} theme="light" />
            <Loop id={id} theme="dark" />
          </div>
          <h3>{name}</h3>
          <span className="pro-progress-status">Not in Pro yet</span>
          <p>{description}</p>
        </li>
      ))}
    </ul>
  );
}

/** Downloads and plays only on screen. The loop of the other theme is hidden, so it never loads. */
function Loop({ id, theme }: { id: string; theme: "light" | "dark" }) {
  const ref = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const inView = useInView(ref);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (inView && !reducedMotion) video.play().catch(() => {});
    else video.pause();
  }, [inView, reducedMotion]);
  const file = `./progress/${id}-${theme}`;
  return (
    <div className="pro-progress-loop" data-theme-only={theme}>
      <img src={media[`${file}.webp`]} alt="" width={720} height={576} loading="lazy" />
      <video ref={ref} src={media[`${file}.mp4`]} muted loop playsInline preload="none" />
    </div>
  );
}
