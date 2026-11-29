"use client";

import { createContext, use } from "react";

/** Numbers and links the landing page shows. Built on the server so the docs content stays there. */
export type HomeStats = {
  componentCount: number;
  componentsFormatted: string;
  githubStars: number;
  githubStarsFormatted: string;
  componentsHref: string;
  categories: { label: string; href: string; count: number }[];
};

export const HomeStatsContext = createContext<HomeStats | null>(null);

export function useHomeStats() {
  const stats = use(HomeStatsContext);
  if (!stats) throw new Error("useHomeStats needs HomePage around it");
  return stats;
}
