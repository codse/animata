"use client";

import { useEffect, useState } from "react";

import { GITHUB_STARS } from "@/config/github-stars";
import { siteConfig } from "@/config/site";

const REPO_API = siteConfig.links.github.replace("github.com/", "api.github.com/repos/");

/** One request per page load, shared by every count on the page. */
let request: Promise<number> | undefined;

function liveStars() {
  request ??= fetch(REPO_API)
    .then((response) => (response.ok ? response.json() : null))
    .then((repo) =>
      typeof repo?.stargazers_count === "number" ? repo.stargazers_count : GITHUB_STARS,
    )
    .catch(() => GITHUB_STARS);
  return request;
}

/** The repo's star count: the saved one at first, the live one once GitHub answers. */
export function useGitHubStars() {
  const [stars, setStars] = useState(GITHUB_STARS);
  useEffect(() => {
    let mounted = true;
    liveStars().then((count) => {
      if (mounted) setStars(count);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return stars;
}
