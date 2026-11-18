"use client";

import dynamic from "next/dynamic";
import { ComponentStage } from "@/components/component-stage";
import { publishedPlaygroundLoaders } from "@/lib/generated/published-loaders";
import "./playground.css";

/** Reserve the same chrome as the editor before its client bundle is ready. */
function PlaygroundPlaceholder() {
  return (
    <ComponentStage
      preview={<span role="status">Opening live controls…</span>}
      panel={
        <div className="playground-loading-controls" aria-hidden="true">
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <span key={row} />
          ))}
        </div>
      }
    />
  );
}

const playgrounds = Object.fromEntries(
  Object.entries(publishedPlaygroundLoaders).map(([path, load]) => [
    path,
    dynamic(load, {
      loading: () => <PlaygroundPlaceholder />,
      ssr: false,
    }),
  ]),
);
export function getPlayground(path: string) {
  return playgrounds[path];
}
