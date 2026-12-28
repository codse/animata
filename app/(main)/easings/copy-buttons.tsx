import { useEffect, useState } from "react";
import type { MoveId } from "./presets";
import { FORMATS, type FormatId, snippet } from "./snippets";
import type { Timing } from "./timing";

/** Copies the easing in one press: each button is a format. */
export function CopyButtons({ move, timing }: { move: MoveId; timing: Timing }) {
  const [last, setLast] = useState<{ id: FormatId; copied: boolean }>();
  useEffect(() => {
    if (!last) return;
    const timer = window.setTimeout(() => setLast(undefined), 2000);
    return () => window.clearTimeout(timer);
  }, [last]);

  const copy = async (id: FormatId) => {
    let copied = true;
    try {
      await navigator.clipboard.writeText(snippet(id, move, timing));
    } catch {
      copied = false;
    }
    setLast({ id, copied });
  };

  const paste = FORMATS.find(({ id }) => id === last?.id)?.paste;
  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box
    <div className="easing-copy" role="group" aria-labelledby="easing-copy-label">
      <span id="easing-copy-label" className="easing-muted">
        Copy
      </span>
      {FORMATS.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          data-result={last?.id === id ? (last.copied ? "Copied" : "Try again") : undefined}
          onClick={() => copy(id)}
        >
          <span>{name}</span>
        </button>
      ))}
      <span className="sr-only" role="status">
        {last && (last.copied ? `Copied. ${paste}` : "Copying failed.")}
      </span>
    </div>
  );
}
