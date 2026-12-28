import { type ClipboardEvent, type KeyboardEvent, useState } from "react";
import { type Bezier, clamp } from "./timing";

const FIELDS = [
  { name: "x1", label: "First handle, across", min: 0, max: 1 },
  { name: "y1", label: "First handle, up", min: -1, max: 2 },
  { name: "x2", label: "Second handle, across", min: 0, max: 1 },
  { name: "y2", label: "Second handle, up", min: -1, max: 2 },
];

const round = (value: number) => Math.round(value * 1000) / 1000;
const fit = (value: number, index: number) =>
  round(clamp(value, FIELDS[index].min, FIELDS[index].max));

/** The four numbers in text such as `0.32, 0.72, 0, 1` or `cubic-bezier(.32,.72,0,1)`. */
function parseBezier(text: string): Bezier | undefined {
  const inside = text.match(/\(([^)]*)\)/)?.[1] ?? text;
  const parts = inside.replace(/[[\];]/g, "").split(/[\s,_]+/);
  const numbers = parts.filter(Boolean).map(Number);
  if (numbers.length !== 4 || !numbers.every(Number.isFinite)) return;
  const [x1, y1, x2, y2] = numbers.map(fit);
  return [x1, y1, x2, y2];
}

/** A curve's exact numbers. Pasting a whole curve into any of them fills all four. */
export function BezierFields({
  bezier,
  onChange,
  onDone,
}: {
  bezier: Bezier;
  onChange: (bezier: Bezier) => void;
  onDone: () => void;
}) {
  /** What is being typed, which may not be a number yet, such as "0." or "-". */
  const [draft, setDraft] = useState<{ index: number; text: string }>();

  const set = (index: number, value: number) => {
    const next = [...bezier] as [number, number, number, number];
    next[index] = fit(value, index);
    onChange(next);
  };
  const type = (index: number, text: string) => {
    const typed = text.replace(",", ".");
    setDraft({ index, text: typed });
    if (typed.trim() && Number.isFinite(Number(typed))) set(index, Number(typed));
  };
  const finish = () => {
    if (!draft) return;
    setDraft(undefined);
    onDone();
  };
  const press = (event: KeyboardEvent, index: number) => {
    if (event.key === "Enter") return finish();
    const by = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const value = fit(bezier[index] + by * (event.shiftKey ? 0.1 : 0.01), index);
    setDraft({ index, text: String(value) });
    set(index, value);
  };
  const paste = (event: ClipboardEvent) => {
    const pasted = parseBezier(event.clipboardData.getData("text"));
    if (!pasted) return;
    event.preventDefault();
    setDraft(undefined);
    onChange(pasted);
    onDone();
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box
    <div className="easing-numbers" role="group" aria-label="Curve numbers">
      {FIELDS.map(({ name, label }, index) => (
        <label key={name}>
          <span aria-hidden="true">{name}</span>
          <input
            type="text"
            autoComplete="off"
            aria-label={label}
            value={draft?.index === index ? draft.text : String(bezier[index])}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => type(index, event.target.value)}
            onKeyDown={(event) => press(event, index)}
            onPaste={paste}
            onBlur={finish}
          />
        </label>
      ))}
    </div>
  );
}
