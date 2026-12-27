import { highlightCode } from "./highlight-code";

export type HighlightRequest = { path: string; code: string }[];
export type HighlightResponse = { path: string; html: string };

/** Answers with one file at a time, so the first one shows its colors without waiting for the rest. */
self.onmessage = ({ data }: MessageEvent<HighlightRequest>) => {
  for (const { path, code } of data) {
    const html = highlightCode(code, path.split(".").pop() ?? "");
    self.postMessage({ path, html } satisfies HighlightResponse);
  }
};
