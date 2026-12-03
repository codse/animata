"use client";

import { useSyncExternalStore } from "react";

import { GITHUB_STARS } from "@/config/github-stars";
import { siteConfig } from "@/config/site";

/** The same repository the star links point at, or none when the site's source is not public. */
const REPO_API = siteConfig.repo?.url.replace("github.com/", "api.github.com/repos/");

let stars = GITHUB_STARS;
/** One request per page load, started by the first count on screen and shared by the rest. */
let request: Promise<void> | undefined;

function subscribe(notify: () => void) {
  if (!REPO_API) return () => {};
  request ??= fetch(REPO_API)
    .then((response) => (response.ok ? response.json() : null))
    .then((repo) => {
      if (typeof repo?.stargazers_count === "number") stars = repo.stargazers_count;
    })
    .catch(() => {});
  request.then(notify);
  return () => {};
}

/** The repo's star count: the saved one at first, the live one once GitHub answers. */
export function useGitHubStars() {
  return useSyncExternalStore(
    subscribe,
    () => stars,
    () => GITHUB_STARS,
  );
}
