import type { PointerEventHandler, Ref } from "react";
import { siteMedia } from "@/lib/site-media";
import type { MoveId } from "./presets";

export interface DemoPhoneRefs {
  phone: Ref<HTMLDivElement>;
  screen: Ref<HTMLDivElement>;
  dim: Ref<HTMLDivElement>;
  piece: (id: MoveId) => Ref<HTMLDivElement>;
}

const BUTTONS: { label: string; opens: MoveId; path: string }[] = [
  {
    label: "Details",
    opens: "sheet",
    path: "M20.5 12a8.5 8.5 0 1 1-17 0 8.5 8.5 0 0 1 17 0zM12 11v5M12 8v.1",
  },
  {
    label: "Save",
    opens: "toast",
    path: "M12 19.5S4 15 4 9.3A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 8 2.3c0 5.7-8 10.2-8 10.2z",
  },
  {
    label: "Remind me",
    opens: "dialog",
    path: "M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5h4",
  },
  { label: "More", opens: "menu", path: "M6 12h.1M12 12h.1M18 12h.1" },
];

/**
 * A small painting app, drawn at 340 by 700 and scaled to fit. Its buttons open the four
 * components. The parts that look like controls inside them are pictures of controls.
 */
export function DemoPhone({
  refs,
  onPointerDown,
  onOpen,
}: {
  refs: DemoPhoneRefs;
  onPointerDown: PointerEventHandler<HTMLDivElement>;
  onOpen: (id: MoveId) => void;
}) {
  return (
    <div className="easing-phone" ref={refs.phone} onPointerDown={onPointerDown}>
      <div className="easing-screen" ref={refs.screen}>
        {/* biome-ignore lint/performance/noImgElement: a background for the demo, already sized */}
        <img src={siteMedia("easings/low-tide.webp")} alt="" width={680} height={1400} />
        <div className="easing-bar">
          {BUTTONS.map(({ label, opens, path }) => (
            <button key={label} type="button" aria-label={label} onClick={() => onOpen(opens)}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={path} />
              </svg>
            </button>
          ))}
        </div>
        <div className="easing-dim" ref={refs.dim} />
        <div className="easing-card easing-sheet" ref={refs.piece("sheet")}>
          <u />
          <b>Low Tide at Pourville</b>
          <span className="easing-muted">Claude Monet, 1882</span>
          <p>
            He came back to these cliffs all summer, painting the same water in different light.
          </p>
          <dl>
            <dt>Made with</dt>
            <dd>Oil on canvas</dd>
            <dt>Lives at</dt>
            <dd>Cleveland Museum of Art</dd>
          </dl>
          <i className="easing-solid">Listen to the story</i>
        </div>
        <div className="easing-card easing-toast" ref={refs.piece("toast")}>
          <span>Saved to your collection</span>
          <b>Undo</b>
        </div>
        <div className="easing-card easing-menu" ref={refs.piece("menu")}>
          <span>Share</span>
          <span>Set as wallpaper</span>
          <span>More by Monet</span>
          <span>Find on the map</span>
          <span>Hide this one</span>
        </div>
        <div className="easing-card easing-dialog" ref={refs.piece("dialog")}>
          <b>A painting a day?</b>
          <p className="easing-muted">We’ll bring you one new painting every morning at nine.</p>
          <div>
            <i>Not now</i>
            <i className="easing-solid">Remind me</i>
          </div>
        </div>
      </div>
    </div>
  );
}
