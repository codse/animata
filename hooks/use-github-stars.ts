"use client";

import useSWR from "swr";

import { GITHUB_STARS } from "@/config/github-stars";
import { siteConfig } from "@/config/site";

const REPO_API = siteConfig.links.github.replace(
  "https://github.com/",
  "https://api.github.com/repos/",
);
const CACHE_KEY = "animata-github-stars";
/** One lookup an hour per browser keeps well inside GitHub's unauthenticated rate limit. */
const MAX_AGE_MS = 60 * 60 * 1000;

function readCache() {
  try {
    const cached = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    if (typeof cached?.stars === "number" && Date.now() - cached.at < MAX_AGE_MS)
      return cached.stars;
  } catch {}
  return null;
}

async function fetchStars(): Promise<number> {
  const cached = readCache();
  if (cached !== null) return cached;
  const response = await fetch(REPO_API, { headers: { Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const { stargazers_count: stars } = await response.json();
  if (typeof stars !== "number") throw new Error("GitHub sent no star count");
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ stars, at: Date.now() }));
  } catch {}
  return stars;
}

/**
 * The repo's star count. Pages render at once with the count saved at build time, then pick up
 * the live count once it arrives; if GitHub can't be reached, the saved count stays.
 */
export function useGitHubStars() {
  const { data } = useSWR("github-stars", fetchStars, {
    fallbackData: GITHUB_STARS,
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    shouldRetryOnError: false,
    dedupingInterval: MAX_AGE_MS,
  });
  return data;
}
