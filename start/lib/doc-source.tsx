import { useEffect, useState } from "react";
import { type DocSourceData, getDocSource } from "../server/docs";
import { MdxContent } from "./mdx-run";
import { fetchStaticData, readsStaticData } from "./static-data";

/**
 * A component's Source tab. Its highlighted files are the largest part of a page, so they come
 * in their own request: the workbench mounts this once the page is idle or the tab is opened.
 */
export function DocSource({ slug }: { slug: string }) {
  // Retry starts a fresh request.
  const [attempt, setAttempt] = useState(0);
  return (
    <SourceRequest key={attempt} slug={slug} onRetry={() => setAttempt((count) => count + 1)} />
  );
}

function SourceRequest({ slug, onRetry }: { slug: string; onRetry: () => void }) {
  const [source, setSource] = useState<DocSourceData | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const request = readsStaticData
      ? fetchStaticData<DocSourceData>("docs-source", slug)
      : getDocSource({ data: slug }).then((data) => data as DocSourceData);
    request
      .then((data) => {
        if (!cancelled) setSource(data);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);
  if (source) return <MdxContent mdx={source} />;
  if (!failed) return null;
  return (
    <div className="py-8 text-center text-sm text-muted-foreground">
      <p>The source didn't load. Check your connection, then try again.</p>
      <button
        type="button"
        className="mt-3 rounded-md border px-3 py-1.5 font-medium text-foreground"
        onClick={onRetry}
      >
        Retry
      </button>
    </div>
  );
}
