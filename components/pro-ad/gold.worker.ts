/** Shapes and draws one gold ad away from the page's own thread. See `use-gold.ts` for the page's side. */
import { coinRelief, createGold, type GoldSurface, plateRelief } from "./gold";

export type GoldSize = { width: number; height: number; density: number };
export type GoldRequest =
  | ({ type: "start"; canvas: OffscreenCanvas; kind: "plate" | "coin"; price: string } & GoldSize)
  | ({ type: "size" } & GoldSize)
  | { type: "light"; x: number; y: number }
  | { type: "turn"; radians: number };
/** `slow`: drawing takes too long here to repeat on every frame. */
export type GoldReply = { type: "ready"; slow: boolean } | { type: "failed" };

/** Half of a frame at 60 a second, which leaves the page the other half. */
const FRAME_SHARE = 8;

/** The types of a worker's own scope clash with the page's, so only what is used here is named. */
const scope = self as unknown as {
  fonts: FontFaceSet;
  onmessage: (event: MessageEvent<GoldRequest>) => void;
  postMessage: (reply: GoldReply) => void;
};

const fontUrl = new URL(
  "@fontsource/urbanist/files/urbanist-latin-600-normal.woff2",
  import.meta.url,
);

/** A slow font is not worth waiting for: without it the letters fall back to sans. */
const loadFont = () => {
  const font = new FontFace("Urbanist", `url(${fontUrl})`, { weight: "600" });
  scope.fonts.add(font);
  return Promise.race([
    font.load().catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);
};

let surface: GoldSurface | undefined;
let resize: ((size: GoldSize) => void) | undefined;
let latest: GoldSize | undefined;

async function start({ canvas, kind, price }: Extract<GoldRequest, { type: "start" }>) {
  await loadFont();
  const made = createGold(canvas, kind);
  if (!made || !latest) return scope.postMessage({ type: "failed" });
  canvas.addEventListener("webglcontextlost", () => scope.postMessage({ type: "failed" }));
  resize = ({ width, height, density }) => {
    made.resize(
      width,
      height,
      density,
      kind === "plate"
        ? plateRelief(width, height, density)
        : coinRelief(Math.min(width, height, 320), price),
    );
    // Uncaught on a later size, so it reaches the page as the worker's error.
    if (made.broken()) throw new Error("The gold could not be drawn");
  };
  resize(latest);
  surface = made;
  // The first drawing also warms the shader up, so the second one tells.
  made.time();
  const slow = made.time() > FRAME_SHARE;
  scope.postMessage(made.broken() ? { type: "failed" } : { type: "ready", slow });
}

scope.onmessage = ({ data }) => {
  if (data.type === "light") surface?.setLight(data.x, data.y);
  else if (data.type === "turn") surface?.setTurn(data.radians);
  else {
    latest = data;
    if (data.type === "size") resize?.(data);
    else start(data).catch(() => scope.postMessage({ type: "failed" }));
  }
};
