"use client";

import {
  type DialConfig,
  type DialKitController,
  DialRoot,
  type ResolvedValues,
  useDialKitController,
} from "dialkit";
import { useTheme } from "next-themes";
import { type ReactNode, useCallback, useRef, useState } from "react";
import { ComponentStage, useStageDetails } from "@/components/component-stage";
import "dialkit/styles.css";
import "./playground.css";

function formatProp(name: string, value: unknown) {
  if (value === undefined || typeof value === "function") return null;
  if (value === true) return name;
  if (typeof value === "string") return `${name}=${JSON.stringify(value)}`;
  return `${name}={${JSON.stringify(value)}}`;
}

function toSnippet(title: string, sourceId: string, props: Record<string, unknown>) {
  const name = title.replace(/\s+/g, "");
  const attributes = Object.entries(props)
    .map(([key, value]) => formatProp(key, value))
    .filter(Boolean)
    .map((line) => `  ${line}`);
  return [`import ${name} from "@/animata/${sourceId}";`, "", `<${name}`, ...attributes, "/>"].join(
    "\n",
  );
}

/** Editor adapters stay outside installable components and gallery stories. */
export function createPlayground<C extends DialConfig>({
  id,
  title,
  config,
  render,
  getProps,
}: {
  id: string;
  title: string;
  config: C;
  render: (
    controller: DialKitController<C>,
    context: { reportProps: (props: Record<string, unknown>) => void },
  ) => ReactNode;
  getProps: (values: ResolvedValues<C>) => Record<string, unknown>;
}) {
  return function Playground() {
    const controller = useDialKitController(title, config, { id: `animata:${id}`, persist: false });
    const details = useStageDetails();
    const { resolvedTheme } = useTheme();
    const [replayKey, setReplayKey] = useState(0);
    const currentProps = useRef<Record<string, unknown> | undefined>(undefined);
    const reportProps = useCallback((props: Record<string, unknown>) => {
      currentProps.current = props;
    }, []);
    const serialized = JSON.stringify(controller.values);
    const defaults = useRef(serialized);
    const replayed = useRef(serialized);

    // Replays once a change is finished, not on every step of a drag. A host that
    // reports its own props holds running state, which a replay would throw away.
    function replayIfChanged() {
      if (currentProps.current) return;
      requestAnimationFrame(() => {
        const latest = JSON.stringify(controller.getValues());
        if (latest === replayed.current) return;
        replayed.current = latest;
        setReplayKey((value) => value + 1);
      });
    }

    function reset() {
      controller.resetValues();
      currentProps.current = undefined;
      replayed.current = defaults.current;
      setReplayKey((value) => value + 1);
    }

    return (
      <ComponentStage
        replayKey={replayKey}
        preview={render(controller, { reportProps })}
        getCode={() =>
          toSnippet(
            title,
            details?.sourceId ?? id,
            currentProps.current ?? getProps(controller.getValues()),
          )
        }
        panel={
          <div
            className="playground-dials"
            role="group"
            aria-label="Component props"
            onPointerUp={replayIfChanged}
            onBlur={replayIfChanged}
          >
            <DialRoot
              mode="inline"
              theme={resolvedTheme === "dark" ? "dark" : "light"}
              productionEnabled
            />
          </div>
        }
        footerAction={
          serialized !== defaults.current ? (
            <button type="button" className="stage-reset" onClick={reset}>
              Reset
            </button>
          ) : undefined
        }
      />
    );
  };
}
