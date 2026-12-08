export type StoryArgType = {
  table?: { disable?: boolean };
  control?: unknown;
  options?: string[];
};

export type Control = { type?: string; min?: number; max?: number; step?: number };

export function readControl(argType?: StoryArgType): Control {
  const control = argType?.control;
  if (typeof control === "string") return { type: control };
  if (control && typeof control === "object") return control as Control;
  return {};
}

/** A range that fits the default when the story does not declare one. */
export function inferRange(value: number): [number, number, number] {
  if (Number.isInteger(value)) {
    const max = Math.max(10, Math.abs(value) * 4);
    return [Math.min(0, value * 4), max, 1];
  }
  if (value > 0 && value <= 1) return [0, 1, 0.01];
  const max = Math.max(1, Math.abs(value) * 4);
  return [Math.min(0, value * 4), max, max <= 10 ? 0.05 : 0.5];
}

/** The slider range for a number prop: the story's own, else one that fits the default. */
export function numberRange(value: number, argType?: StoryArgType): [number, number, number] {
  const control = readControl(argType);
  const [min, max, step] =
    control.min !== undefined && control.max !== undefined
      ? [control.min, control.max, control.step ?? (Number.isInteger(value) ? 1 : 0.01)]
      : inferRange(value);
  return [Math.min(min, value), Math.max(max, value), step];
}
