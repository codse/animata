import type { RefObject } from "react";
import { type Choice, LIBRARY } from "./presets";
import { Thumbnail } from "./thumbnail";
import type { Timing } from "./timing";

/** Every other easing. Wide pages always show it; narrower ones open it from "More". */
export function EasingLibrary({
  choice,
  custom,
  listRef,
  onChoose,
  onClose,
}: {
  choice: Choice;
  custom: Timing | null;
  listRef: RefObject<HTMLDivElement | null>;
  onChoose: (choice: Choice) => void;
  onClose: () => void;
}) {
  return (
    <div className="easing-library">
      <div className="easing-row">
        <h2>More</h2>
        <button type="button" onClick={onClose}>
          Done
        </button>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add its own box */}
      <div className="easing-list" ref={listRef} role="group" aria-label="More easings">
        {custom && (
          <section className="easing-yours" aria-label="Yours">
            <h3>Yours</h3>
            <button
              type="button"
              aria-pressed={choice.type === "custom"}
              onClick={() => onChoose({ type: "custom" })}
            >
              <Thumbnail name="Custom" shape={custom} />
              <span>Custom</span>
            </button>
          </section>
        )}
        {LIBRARY.map((group) => (
          <section key={group.name} aria-label={group.name}>
            <h3>{group.name}</h3>
            {group.presets.map(({ name, tech }) => (
              <button
                key={name}
                type="button"
                aria-pressed={choice.type === "preset" && choice.name === name}
                onClick={() => onChoose({ type: "preset", name })}
              >
                <Thumbnail name={name} />
                <span>{name}</span>
                <small>{tech}</small>
              </button>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
