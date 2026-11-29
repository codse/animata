"use client";

import { useEffect, useState } from "react";
import { publishedComponentLoaders } from "@/lib/generated/published-loaders";

export function AnimataRenderer({
  subpath,
  ...props
}: { subpath: string } & Record<string, unknown>) {
  const [Component, setComponent] = useState<React.ComponentType<Record<string, unknown>> | null>(
    null,
  );

  useEffect(() => {
    const load = publishedComponentLoaders[subpath];
    if (!load) return;
    load()
      .then((mod) =>
        setComponent(() => mod.default as React.ComponentType<Record<string, unknown>>),
      )
      .catch((err) => console.error(`Failed to load @/animata/${subpath}:`, err));
  }, [subpath]);

  if (!Component) return null;
  return <Component {...props} />;
}
