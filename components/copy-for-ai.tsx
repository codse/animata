"use client";

import { Check, ChevronDown, Code2, Copy, FileText, Terminal } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ChatGPTIcon, ClaudeIcon, V0Icon } from "@/components/ai-brand-icons";
import * as Menu from "@/components/ui/lazy-dropdown-menu";
import { siteConfig } from "@/config/site";
import { proSourceCopy } from "@/lib/pro-metrics";

const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || siteConfig.url).replace(/\/$/, "");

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
  pro = false,
}: {
  markdownHref: string;
  title: string;
  sourceId: string;
  sourceCode?: string;
  /** Pro items install from the token-gated registry, which v0 cannot read. */
  pro?: boolean;
}) {
  const [state, setState] = useState<CopyState>({ status: "idle" });
  const [container, setContainer] = useState<HTMLElement | null>(null);
  // Radix moves focus with the pointer, so the menu draws a focus ring only while keys drive it.
  const [input, setInput] = useState<"pointer" | "keyboard">("pointer");
  const root = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // The menu renders inside the shell, where the color tokens live, not at the end of the body.
  useEffect(() => setContainer(root.current?.closest<HTMLElement>(".library-shell") ?? null), []);

  const registryUrl = `${SITE_URL}/r/${sourceId}.json`;
  const install = pro
    ? `npx shadcn@latest add @animata-pro/${sourceId.replace("/", "-")}`
    : `npx shadcn@latest add ${registryUrl}`;
  const prompt = `Read ${SITE_URL}${markdownHref} and help me use the ${title} component from Animata in my project.`;
  const handoffs = [
    {
      label: "ChatGPT",
      icon: ChatGPTIcon,
      href: `https://chatgpt.com/?q=${encodeURIComponent(prompt)}`,
    },
    {
      label: "Claude",
      icon: ClaudeIcon,
      href: `https://claude.ai/new?q=${encodeURIComponent(prompt)}`,
    },
    ...(pro
      ? []
      : [
          {
            label: "v0",
            icon: V0Icon,
            href: `https://v0.dev/chat/api/open?url=${encodeURIComponent(registryUrl)}`,
          },
        ]),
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
        <Menu.Trigger
          className="copy-for-ai-more"
          aria-label="More copy options"
          onPointerDown={() => setInput("pointer")}
          onKeyDown={() => setInput("keyboard")}
        >
          <ChevronDown size={14} aria-hidden />
        </Menu.Trigger>
        <Menu.Portal container={container}>
          <Menu.Content
            className="copy-menu"
            data-input={input}
            align="end"
            sideOffset={6}
            onKeyDown={() => setInput("keyboard")}
            onPointerMove={() => setInput("pointer")}
          >
            <Menu.Item className="copy-menu-item" asChild>
              <a href={markdownHref} target="_blank" rel="noreferrer">
                <FileText size={16} aria-hidden />
                View as Markdown
              </a>
            </Menu.Item>
            <Menu.Item className="copy-menu-item" onSelect={() => copy("install command", install)}>
              <Terminal size={16} aria-hidden />
              Copy install command
            </Menu.Item>
            {sourceCode && (
              <Menu.Item
                className="copy-menu-item"
                onSelect={() => {
                  void copy("source", sourceCode);
                  if (pro) proSourceCopy(sourceId);
                }}
              >
                <Code2 size={16} aria-hidden />
                Copy component source
              </Menu.Item>
            )}
            <Menu.Group>
              <Menu.Label className="copy-menu-label">Open in</Menu.Label>
              {handoffs.map((item) => (
                <Menu.Item key={item.label} className="copy-menu-item" asChild>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Open in ${item.label}`}
                  >
                    <item.icon />
                    {item.label}
                  </a>
                </Menu.Item>
              ))}
            </Menu.Group>
          </Menu.Content>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );
}
