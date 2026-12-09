"use client";

import { type DialConfig, DialRoot, useDialKitController } from "dialkit";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useRef } from "react";
import "dialkit/styles.css";
import "./playground.css";

import { type Control, numberRange, readControl, type StoryArgType } from "./dial-range";

export type { StoryArgType };

const COLOR_NAME = /(colou?r|accent|fill|stroke|tint)$/i;
const COLOR_VALUE = /^(#[0-9a-f]{3,8}|(rgba?|hsla?|oklch|oklab|lab|lch|color)\()/i;

/** Declared colors, color-named args with a valid color, and literal color values. */
function isColor(key: string, value: string, control: Control) {
  if (control.type === "color") return true;
  const valid = typeof CSS !== "undefined" && CSS.supports("color", value);
  return valid && (COLOR_NAME.test(key) || COLOR_VALUE.test(value.trim()));
}

/** Named colors become hex, which the color picker can edit. Unknown values pass through. */
function toHex(color: string) {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return color;
  context.fillStyle = "#000001";
  context.fillStyle = color;
  return context.fillStyle === "#000001" ? color : context.fillStyle;
}

/** Maps story args to DialKit controls. Args DialKit cannot edit stay out of the panel. */
export function toDialConfig(
  args: Record<string, unknown>,
  argTypes: Record<string, StoryArgType>,
  keys: string[],
): DialConfig {
  const config: DialConfig = {};
  for (const key of keys) {
    const value = args[key];
    const argType = argTypes[key];
    const control = readControl(argType);
    if (argType?.options?.length) {
      config[key] = {
        type: "select",
        options: argType.options.map(String),
        default: String(value),
      };
    } else if (typeof value === "boolean") {
      config[key] = value;
    } else if (typeof value === "number") {
      const [min, max, step] = numberRange(value, argType);
      config[key] = [value, min, max, step];
    } else if (typeof value === "string") {
      // A declared color gets the picker even when the story uses a name such as "purple".
      config[key] = isColor(key, value, control) ? { type: "color", default: toHex(value) } : value;
    }
  }
  return config;
}

/**
 * DialKit editor for a story's args. Values flow to the preview as they change; the stage
 * remounts the preview once a change is finished so components that read props at mount update.
 */
export default function StoryDials({
  id,
  title,
  args,
  argTypes,
  keys,
  resetSignal,
  onChange,
  onCommit,
}: {
  id: string;
  title: string;
  args: Record<string, unknown>;
  argTypes: Record<string, StoryArgType>;
  keys: string[];
  /** Increment to restore the story defaults. */
  resetSignal: number;
  onChange: (values: Record<string, unknown>) => void;
  onCommit: () => void;
}) {
  // The config is built once from the story's initial args; later edits come from DialKit.
  // biome-ignore lint/correctness/useExhaustiveDependencies: Rebuilding on each edit would reset the panel.
  const config = useMemo(() => toDialConfig(args, argTypes, keys), [id]);
  const controller = useDialKitController(title, config, {
    id: `animata:story:${id}`,
    persist: false,
  });
  const { resolvedTheme } = useTheme();
  const serialized = JSON.stringify(controller.values);
  const committed = useRef(serialized);
  const latestChange = useRef(onChange);
  latestChange.current = onChange;

  useEffect(() => {
    latestChange.current(JSON.parse(serialized) as Record<string, unknown>);
  }, [serialized]);

  const resets = useRef(resetSignal);
  useEffect(() => {
    if (resets.current === resetSignal) return;
    resets.current = resetSignal;
    controller.resetValues();
    committed.current = JSON.stringify(controller.getValues());
  }, [resetSignal, controller]);

  function commitIfChanged() {
    requestAnimationFrame(() => {
      const latest = JSON.stringify(controller.getValues());
      if (latest === committed.current) return;
      committed.current = latest;
      onCommit();
    });
  }

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: Listens for changes finishing inside DialKit's own controls.
    <div
      className="playground-dials"
      onPointerUp={commitIfChanged}
      onKeyUp={commitIfChanged}
      onBlur={commitIfChanged}
    >
      {/* The default thumbnail versions screenshot the whole page whenever the panel mounts,
          which stalls the main thread for seconds on canvas-heavy previews. */}
      <DialRoot
        versions="menu"
        mode="inline"
        theme={resolvedTheme === "dark" ? "dark" : "light"}
        productionEnabled
      />
    </div>
  );
}
