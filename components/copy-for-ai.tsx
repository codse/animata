"use client";

import * as Menu from "@radix-ui/react-dropdown-menu";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Code2,
  Copy,
  FileText,
  Plug,
  Terminal,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { siteConfig } from "@/config/site";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || siteConfig.url).replace(/\/$/, "");
/** The MCP server runs only on the live site, so its links never follow the local app URL. */
const MCP_URL = `${siteConfig.url}/api/mcp`;
const MCP_LINKS = [
  {
    label: "Add MCP to Cursor",
    href: `cursor://anysphere.cursor-deeplink/mcp/install?name=animata&config=${encodeURIComponent(
      btoa(JSON.stringify({ url: MCP_URL })),
    )}`,
  },
  {
    label: "Add MCP to VS Code",
    href: `vscode:mcp/install?${encodeURIComponent(
      JSON.stringify({ name: "animata", type: "http", url: MCP_URL }),
    )}`,
  },
];

type CopyState = { status: "idle" } | { status: "copied" | "error"; label: string };

/** Writes text that may still be loading. */
async function writeClipboard(text: string | Promise<string>) {
  // Safari keeps the click's permission only when the clipboard write starts before the text resolves.
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
    const blob = Promise.resolve(text).then((value) => new Blob([value], { type: "text/plain" }));
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
    return;
  }
  await navigator.clipboard.writeText(await text);
}

function fetchText(url: string) {
  return fetch(url).then((response) => {
    if (!response.ok) throw new Error(`${response.status}`);
    return response.text();
  });
}

/**
 * Copy page: the main action copies the page as Markdown (description, install command, props
 * and full source). The menu holds the narrower copies, the Markdown itself, and hand-offs that
 * open this page in an AI chat or in v0.
 */
export function CopyForAI({
  markdownHref,
  title,
  sourceId,
  sourceCode,
}: {
  markdownHref: string;
  title: string;
  sourceId: string;
  sourceCode?: string;
}) {
  const [state, setState] = useState<CopyState>({ status: "idle" });
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // The menu renders inside the shell, where the color tokens live, not at the end of the body.
  useEffect(() => setContainer(root.current?.closest<HTMLElement>(".library-shell") ?? null), []);

  const registryUrl = `${SITE_URL}/r/${sourceId}.json`;
  const install = `npx shadcn@latest add ${registryUrl}`;
  const prompt = `Read ${SITE_URL}${markdownHref} and help me use the ${title} component from Animata in my project.`;
  const handoffs = [
    { label: "Open in ChatGPT", href: `https://chatgpt.com/?q=${encodeURIComponent(prompt)}` },
    { label: "Open in Claude", href: `https://claude.ai/new?q=${encodeURIComponent(prompt)}` },
    {
      label: "Open in v0",
      href: `https://v0.dev/chat/api/open?url=${encodeURIComponent(registryUrl)}`,
    },
  ];

  async function copy(label: string, text: string | Promise<string>) {
    try {
      await writeClipboard(text);
      setState({ status: "copied", label });
    } catch {
      setState({ status: "error", label });
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState({ status: "idle" }), 2500);
  }

  const message =
    state.status === "idle"
      ? "Copy page"
      : state.status === "error"
        ? "Copy failed"
        : state.label === "page"
          ? "Copied"
          : `Copied ${state.label}`;

  return (
    <div className="copy-for-ai" ref={root}>
      <button type="button" onClick={() => copy("page", fetchText(markdownHref))}>
        {state.status === "copied" ? (
          <Check size={14} aria-hidden />
        ) : (
          <Copy size={14} aria-hidden />
        )}
        <span role="status">{message}</span>
      </button>
      <Menu.Root modal={false}>
        <Menu.Trigger className="copy-for-ai-more" aria-label="More copy options">
          <ChevronDown size={14} aria-hidden />
        </Menu.Trigger>
        <Menu.Portal container={container}>
          <Menu.Content className="copy-menu" align="end" sideOffset={6}>
            <Menu.Item className="copy-menu-item" asChild>
              <a href={markdownHref} target="_blank" rel="noreferrer">
                <FileText size={14} aria-hidden />
                View as Markdown
                <ArrowUpRight size={12} aria-hidden className="copy-menu-trail" />
              </a>
            </Menu.Item>
            <Menu.Item className="copy-menu-item" onSelect={() => copy("install command", install)}>
              <Terminal size={14} aria-hidden />
              Copy install command
            </Menu.Item>
            {sourceCode && (
              <Menu.Item className="copy-menu-item" onSelect={() => copy("source", sourceCode)}>
                <Code2 size={14} aria-hidden />
                Copy component source
              </Menu.Item>
            )}
            <Menu.Separator className="copy-menu-separator" />
            {MCP_LINKS.map((item) => (
              <Menu.Item key={item.label} className="copy-menu-item" asChild>
                <a href={item.href}>
                  <Plug size={14} aria-hidden />
                  {item.label}
                </a>
              </Menu.Item>
            ))}
            <Menu.Separator className="copy-menu-separator" />
            {handoffs.map((item) => (
              <Menu.Item key={item.label} className="copy-menu-item" asChild>
                <a href={item.href} target="_blank" rel="noreferrer">
                  <span className="copy-menu-icon" aria-hidden />
                  {item.label}
                  <ArrowUpRight size={12} aria-hidden className="copy-menu-trail" />
                </a>
              </Menu.Item>
            ))}
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}
