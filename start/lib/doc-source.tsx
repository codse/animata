import { useEffect, useState } from "react";
import { type DocSourceData, getDocSource } from "../server/docs";
import { MdxContent } from "./mdx-run";
import { fetchStaticData, readsStaticData } from "./static-data";

/**
 * A component's Source tab. Its highlighted files are the largest part of a page, so they come
 * in their own request: the workbench mounts this once the page is idle or the tab is opened.
 */
export function DocSource({ slug }: { slug: string }) {
  const [source, setSource] = useState<DocSourceData | null>(null);
  useEffect(() => {
    let cancelled = false;
    const request = readsStaticData
      ? fetchStaticData<DocSourceData>("docs-source", slug)
      : getDocSource({ data: slug }).then((data) => data as DocSourceData);
    request
      .then((data) => {
        if (!cancelled) setSource(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [slug]);
  return source ? <MdxContent mdx={source} /> : null;
}
