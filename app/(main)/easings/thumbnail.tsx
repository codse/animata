import { FEEL_IDS, FEELS, LIBRARY } from "./presets";
import { type Shape, thumbnail } from "./timing";

const THUMBNAILS = new Map(
  [
    ...FEEL_IDS.map((id) => [FEELS[id].name, FEELS[id].shape] as const),
    ...LIBRARY.flatMap((group) => group.presets.map((item) => [item.name, item.shape] as const)),
  ].map(([name, shape]) => [name, thumbnail(shape)]),
);

/** An easing drawn small. Give a shape for one that isn't in the presets. */
export function Thumbnail({ name, shape }: { name: string; shape?: Shape }) {
  return (
    <svg viewBox="0 0 48 30" aria-hidden="true">
      <path d={shape ? thumbnail(shape) : THUMBNAILS.get(name)} />
    </svg>
  );
}
