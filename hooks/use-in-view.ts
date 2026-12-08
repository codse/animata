"use client";

import { type RefObject, useEffect, useState } from "react";

/**
 * True while the element is within `margin` of the viewport (a CSS margin, as for
 * IntersectionObserver's rootMargin). With `once`, it stays true after the first time.
 */
export function useInView(
  ref: RefObject<Element | null>,
  { margin = "0px", once = false }: { margin?: string; once?: boolean } = {},
) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) observer.disconnect();
      },
      { rootMargin: margin },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, margin, once]);
  return inView;
}
