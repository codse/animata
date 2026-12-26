"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// The frame fills its box; the specimen inside centres the way it does on the stage.
const BLANK =
  "<!doctype html><html><head><style>html,body,.preview-frame-root{height:100%;margin:0}html:root{scrollbar-gutter:auto;scrollbar-width:thin;background:transparent}html:root body{background:transparent}</style></head><body></body></html>";

/**
 * Copies the page's stylesheets into the frame, and keeps copying any that load later. `ready`
 * settles once the first copies have loaded, so nothing renders in the frame unstyled.
 */
function mirrorStyles(source: Document, target: Document) {
  const copies = new Map<Node, Node>();
  const loading: Promise<void>[] = [];
  const isStyle = (node: Node) =>
    node.nodeName === "STYLE" ||
    (node.nodeName === "LINK" && (node as HTMLLinkElement).rel === "stylesheet");
  const add = (node: Node) => {
    if (!isStyle(node) || copies.has(node)) return;
    const copy = target.importNode(node, true);
    copies.set(node, copy);
    target.head.appendChild(copy);
  };
  for (const node of source.head.childNodes) {
    add(node);
    const copy = copies.get(node);
    if (copy?.nodeName === "LINK") {
      const link = copy as HTMLLinkElement;
      loading.push(
        new Promise((resolve) => {
          link.addEventListener("load", () => resolve(), { once: true });
          link.addEventListener("error", () => resolve(), { once: true });
        }),
      );
    }
  }
  // A stylesheet that never answers must not hold the preview back for long.
  const ready = Promise.race([
    Promise.all(loading).then(() => undefined),
    new Promise<void>((resolve) => setTimeout(resolve, 3000)),
  ]);
  const observer = new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) add(node);
      for (const node of record.removedNodes) {
        const copy = copies.get(node);
        copy?.parentNode?.removeChild(copy);
        copies.delete(node);
      }
      // A <style> whose text changes (style injection, hot reload) is copied again.
      if (record.type === "characterData" || record.target.nodeName === "STYLE") {
        const style = record.target.nodeName === "STYLE" ? record.target : record.target.parentNode;
        const copy = style && copies.get(style);
        if (copy && style) copy.textContent = style.textContent;
      }
    }
  });
  observer.observe(source.head, { childList: true, subtree: true, characterData: true });
  const cleanup = () => {
    observer.disconnect();
    for (const copy of copies.values()) copy.parentNode?.removeChild(copy);
  };
  return { cleanup, ready };
}

/**
 * Every script runs in the page, not the frame, so checks such as `node instanceof Element` (which
 * animation libraries use) see the frame's nodes as foreign objects and skip them. Linking each of
 * the frame's DOM prototypes to the page's makes those checks pass. Drag libraries check against the
 * window a node is in instead, so the frame's window gets the page's constructors too. Native DOM
 * methods work on nodes from either window, and nothing else runs in the frame's window.
 */
function adoptPrototypes(source: Window, target: Window) {
  const names = Object.getOwnPropertyNames(target).filter(
    (name) =>
      /^(HTML|SVG|MathML)?\w*(Element|Node|Document|Text|Comment|CharacterData|EventTarget|Fragment)$/.test(
        name,
      ) && typeof (source as unknown as Record<string, unknown>)[name] === "function",
  );
  for (const name of names) {
    const own = (target as unknown as Record<string, { prototype?: object }>)[name]?.prototype;
    const page = (source as unknown as Record<string, { prototype?: object }>)[name]?.prototype;
    if (!own || !page || own === page) continue;
    try {
      Object.setPrototypeOf(own, page);
      Object.defineProperty(target, name, {
        value: (source as unknown as Record<string, unknown>)[name],
        configurable: true,
        writable: true,
      });
    } catch {
      // Some prototypes are immutable; their subclasses are linked instead.
    }
  }
}

/**
 * Key presses inside a frame stay in the frame. Page shortcuts (such as the pager's arrow keys)
 * still apply there, so a key the preview leaves unhandled outside a text field is passed to the
 * page, as it would bubble without the frame.
 */
function forwardKeys(target: Document) {
  const forward = (event: KeyboardEvent) => {
    // A dialog open in the preview keeps its keys, as the page's own dialogs do.
    if (event.defaultPrevented || target.querySelector("[role='dialog'], dialog[open]")) return;
    const origin = event.target as Element | null;
    if (
      origin?.closest?.("input, textarea, select, [contenteditable=''], [contenteditable='true']")
    )
      return;
    window.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: event.key,
        code: event.code,
        altKey: event.altKey,
        ctrlKey: event.ctrlKey,
        metaKey: event.metaKey,
        shiftKey: event.shiftKey,
        repeat: event.repeat,
        bubbles: true,
        cancelable: true,
      }),
    );
  };
  // On the window, so a demo that listens on its document has handled the key by then.
  const view = target.defaultView;
  view?.addEventListener("keydown", forward);
  return () => view?.removeEventListener("keydown", forward);
}

/** Keeps the theme class and font variables on the frame's root in step with the page. */
function mirrorRoot(source: Document, target: Document) {
  const sync = () => {
    // The page's smooth-scroll classes would clip the frame's own scrolling.
    target.documentElement.className = [...source.documentElement.classList]
      .filter((name) => !name.startsWith("lenis"))
      .join(" ");
    const style = source.documentElement.getAttribute("style");
    if (style) target.documentElement.setAttribute("style", style);
    else target.documentElement.removeAttribute("style");
    target.body.className = source.body.className;
  };
  sync();
  const observer = new MutationObserver(sync);
  observer.observe(source.documentElement, { attributes: true });
  observer.observe(source.body, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}

/**
 * Renders its children inside a same-origin iframe, so the component's breakpoints answer to the
 * frame's width instead of the browser window's. The React tree stays in the page: props, context
 * and the props panel keep working as they do outside the frame.
 */
export function PreviewFrame({
  title,
  className,
  style,
  children,
}: {
  title: string;
  className?: string;
  style?: React.CSSProperties;
  children: ReactNode;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [mount, setMount] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const iframe = frame.current;
    if (!iframe) return;
    let cleanups: (() => void)[] = [];
    let ready: Document | null = null;
    const setup = () => {
      const doc = iframe.contentDocument;
      // The srcdoc may be parsed before the effect runs and still fire load afterwards.
      if (!doc?.body || doc === ready || doc.URL !== "about:srcdoc") return;
      ready = doc;
      if (iframe.contentWindow) adoptPrototypes(window, iframe.contentWindow);
      for (const cleanup of cleanups) cleanup();
      const base = doc.createElement("base");
      base.href = document.baseURI;
      doc.head.appendChild(base);
      const styles = mirrorStyles(document, doc);
      cleanups = [styles.cleanup, mirrorRoot(document, doc), forwardKeys(doc), () => base.remove()];
      const root = doc.createElement("div");
      root.className = "preview-frame-root";
      doc.body.appendChild(root);
      cleanups.push(() => root.remove());
      // The copied stylesheets load again in the frame (from cache). Mounting after they apply
      // keeps the component from flashing unstyled text first.
      styles.ready.then(() => {
        if (ready === doc) setMount(root);
      });
    };
    // A srcdoc frame may already be parsed by the time the effect runs.
    if (iframe.contentDocument?.readyState === "complete" && iframe.contentDocument.body) setup();
    iframe.addEventListener("load", setup);
    return () => {
      iframe.removeEventListener("load", setup);
      for (const cleanup of cleanups) cleanup();
      ready = null;
      setMount(null);
    };
  }, []);

  return (
    <>
      <iframe
        ref={frame}
        title={title}
        srcDoc={BLANK}
        // No scripts run in the frame: the page renders into it. Same origin lets the page reach
        // its document; links and forms in a demo still work.
        sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms"
        className={className}
        style={style}
      />
      {mount && createPortal(children, mount)}
    </>
  );
}
