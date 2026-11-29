"use client";

import {
  type HTMLAttributes,
  type ImgHTMLAttributes,
  type ReactNode,
  type Ref,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
  type VideoHTMLAttributes,
} from "react";

import { cn } from "@/lib/utils";

export type ShaderUniforms = Record<string, number | readonly number[]>;
export type ShaderColors = Record<string, string>;
export type ShaderMedia = "image" | "video";
/** Paints the texture a `ShaderCanvas` samples, at the surface's size in device pixels. */
export type ShaderPainter = (context: CanvasRenderingContext2D, dpr: number) => void;

export interface ShaderSurfaceProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "crossOrigin" | "onError"> {
  src: string;
  /**
   * GLSL ES 3.0 body. The prelude declares `uImage`, `uRes` (device px),
   * `uImageRes`, `uDpr`, `uTime` (seconds), `uMotion` (1 while the clock runs,
   * 0 for a still frame), `uIntro` (see `intro`), `uInk` and `uPaper` (premultiplied RGBA from the
   * element's `color` and `background-color`), `outColor`, `luma()`, `imageUv()`
   * (object-fit: cover) and `inkAmount()`, which keeps photo tones whether the
   * ink is darker or lighter than the paper.
   *
   * A body that reads `uTime` redraws from one shared clock, and a body that
   * calls `textureLod` gets a mip chain.
   */
  fragment: string;
  uniforms?: ShaderUniforms;
  /**
   * CSS colors by uniform name, resolved against the element (so `currentColor`
   * and `var()` work) and passed as premultiplied RGBA. An empty string passes
   * transparent. They are read again when the theme changes.
   */
  colors?: ShaderColors;
  /**
   * Seconds over which `uIntro` runs from 0 to 1 after the first draw, then the
   * frame holds. Under reduced motion `uIntro` starts at 1.
   */
  intro?: number;
  /** Sample a still image or a muted looping video. */
  media?: ShaderMedia;
  imgClassName?: string;
  onError?: (event: SyntheticEvent<HTMLImageElement | HTMLVideoElement>) => void;
}

const NO_UNIFORMS: ShaderUniforms = {};
const NO_COLORS: ShaderColors = {};
const USES_TIME = /\buTime\b/;
const USES_LOD = /\btextureLod\s*\(/;
const VAR_NAME = /var\(\s*(--[\w-]+)/g;
const MAX_DPR = 2;
const MAX_PIXELS = 2048 * 2048;

const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const PRELUDE = `#version 300 es
precision highp float;
uniform sampler2D uImage;
uniform vec2 uRes;
uniform vec2 uImageRes;
uniform float uDpr;
uniform float uTime;
uniform float uMotion;
uniform float uIntro;
uniform vec4 uInk;
uniform vec4 uPaper;
out vec4 outColor;
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float inkAmount(vec3 c, float contrast) {
  float inkL = uInk.a > 0.0 ? luma(uInk.rgb / uInk.a) : 0.0;
  float paperL = uPaper.a > 0.0 ? luma(uPaper.rgb / uPaper.a) : 1.0 - step(0.5, inkL);
  float span = paperL - inkL;
  if (abs(span) < 0.05) span = inkL < 0.5 ? 1.0 : -1.0;
  float amount = (inkL + span - luma(c)) / span;
  return clamp((amount - 0.5) * contrast + 0.5, 0.0, 1.0);
}
vec2 imageUv(vec2 frag) {
  float surface = uRes.x / uRes.y;
  float image = uImageRes.x / uImageRes.y;
  vec2 scale = surface > image ? vec2(1.0, image / surface) : vec2(surface / image, 1.0);
  return (frag / uRes - 0.5) * scale + 0.5;
}
`;

interface Program {
  program: WebGLProgram;
  /** Linking in the background; the program cannot draw until the driver finishes. */
  pending: boolean;
  locations: Map<string, WebGLUniformLocation | null>;
  /** Uniforms keep their last value, so ones a draw leaves out go back to zero. */
  zeros: Map<string, number | number[]>;
}

/**
 * Browsers keep about 16 WebGL contexts per page and drop the oldest past that,
 * so every surface renders through one shared context and copies the result
 * into its own 2D canvas.
 */
interface Renderer {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  programs: Map<string, Program | null>;
  /** KHR_parallel_shader_compile, when the browser has it. */
  parallel: { COMPLETION_STATUS_KHR: number } | null;
}

type MediaElement = HTMLImageElement | HTMLVideoElement | HTMLCanvasElement;
type Status = "loading" | "ready" | "plain";

let renderer: Renderer | null | undefined;
const surfaces = new Set<() => void>();

let clock = 0;
let frame = 0;
const ticks = new Set<() => void>();

function watchFrame(tick: () => void) {
  ticks.add(tick);
  if (!frame) frame = requestAnimationFrame(pump);
  return () => {
    ticks.delete(tick);
    if (!ticks.size && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
}

function pump() {
  // performance.now() rather than the frame timestamp, which can trail input
  // events handled in the same frame.
  clock = performance.now() / 1000;
  for (const tick of ticks) tick();
  frame = ticks.size ? requestAnimationFrame(pump) : 0;
}

let reduceMotion = false;
let motionQuery: MediaQueryList | undefined;
const motionWatchers = new Set<() => void>();

function prefersReducedMotion() {
  if (!motionQuery) {
    motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotion = motionQuery.matches;
    motionQuery.addEventListener("change", () => {
      reduceMotion = motionQuery?.matches ?? false;
      for (const watch of motionWatchers) watch();
    });
  }
  return reduceMotion;
}

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

/**
 * Starts compiling and linking. Asking for the result right away would make the page wait for the
 * driver, which takes long enough on first visit to freeze a page of effects, so the status is
 * read later in `settle`.
 */
function link(gl: WebGL2RenderingContext, fragment: string): Program | null {
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, PRELUDE + fragment);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  return { program, pending: true, locations: new Map(), zeros: new Map() };
}

/** Whether a program has finished linking, and whether it linked. */
function settle(r: Renderer, fragment: string, p: Program): Program | null {
  if (!p.pending) return p;
  const { gl, parallel } = r;
  if (parallel && !gl.getProgramParameter(p.program, parallel.COMPLETION_STATUS_KHR)) return p;
  if (gl.getProgramParameter(p.program, gl.LINK_STATUS)) {
    p.pending = false;
    return p;
  }
  // A syntax error lives in the shader's own log, not the program's link log.
  for (const shader of gl.getAttachedShaders(p.program) ?? []) {
    const log = gl.getShaderInfoLog(shader);
    if (log) console.error(log);
  }
  console.error(gl.getProgramInfoLog(p.program));
  gl.deleteProgram(p.program);
  r.programs.set(fragment, null);
  return null;
}

function getRenderer() {
  if (renderer !== undefined) return renderer;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  renderer = gl
    ? { gl, canvas, programs: new Map(), parallel: gl.getExtension("KHR_parallel_shader_compile") }
    : null;
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    renderer = undefined;
    queueMicrotask(() => {
      for (const redraw of surfaces) redraw();
    });
  });
  return renderer;
}

function getProgram(r: Renderer, fragment: string) {
  if (!r.programs.has(fragment)) r.programs.set(fragment, link(r.gl, fragment));
  const program = r.programs.get(fragment);
  return program ? settle(r, fragment, program) : null;
}

function locate(r: Renderer, p: Program, name: string) {
  if (!p.locations.has(name)) p.locations.set(name, r.gl.getUniformLocation(p.program, name));
  return p.locations.get(name) ?? null;
}

function setUniform(
  gl: WebGL2RenderingContext,
  location: WebGLUniformLocation | null,
  value: number | readonly number[],
) {
  if (!location) return;
  if (typeof value === "number") gl.uniform1f(location, value);
  else if (value.length === 2) gl.uniform2fv(location, value);
  else if (value.length === 3) gl.uniform3fv(location, value);
  else gl.uniform4fv(location, value);
}

function uploadUniforms(r: Renderer, p: Program, values: ShaderUniforms) {
  for (const [name, zero] of p.zeros) {
    if (!(name in values)) setUniform(r.gl, locate(r, p, name), zero);
  }
  for (const [name, value] of Object.entries(values)) {
    const location = locate(r, p, name);
    if (!location) continue;
    if (!p.zeros.has(name)) p.zeros.set(name, typeof value === "number" ? 0 : value.map(() => 0));
    setUniform(r.gl, location, value);
  }
}

function render(
  r: Renderer,
  program: Program,
  texture: WebGLTexture | null,
  output: CanvasRenderingContext2D,
  values: ShaderUniforms,
) {
  const { gl } = r;
  const { width, height } = output.canvas;
  if (r.canvas.width < width || r.canvas.height < height) {
    r.canvas.width = Math.max(r.canvas.width, width);
    r.canvas.height = Math.max(r.canvas.height, height);
  }
  gl.viewport(0, 0, width, height);
  // biome-ignore lint/correctness/useHookAtTopLevel: WebGL API, not a React hook
  gl.useProgram(program.program);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(locate(r, program, "uImage"), 0);
  uploadUniforms(r, program, values);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  output.clearRect(0, 0, width, height);
  output.drawImage(r.canvas, 0, r.canvas.height - height, width, height, 0, 0, width, height);
}

function mediaSize(el: MediaElement) {
  if (el instanceof HTMLVideoElement) return [el.videoWidth, el.videoHeight] as const;
  if (el instanceof HTMLCanvasElement) return [el.width, el.height] as const;
  return [el.naturalWidth, el.naturalHeight] as const;
}

function fitTexture(gl: WebGL2RenderingContext, el: MediaElement) {
  const [width, height] = mediaSize(el);
  if (!width || !height) return null;
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const scale = Math.min(1, limit / Math.max(width, height));
  if (scale === 1) return el;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.floor(width * scale));
  canvas.height = Math.max(1, Math.floor(height * scale));
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(el, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function uploadTexture(
  gl: WebGL2RenderingContext,
  texture: WebGLTexture | null,
  el: MediaElement,
  mipmap: boolean,
) {
  gl.getError();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  // Painted canvases have soft transparent edges, so keep their colors premultiplied.
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, el instanceof HTMLCanvasElement);
  const source = fitTexture(gl, el);
  if (!source) return false;
  try {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  } catch {
    return false;
  }
  if (gl.getError() !== gl.NO_ERROR) return false;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(
    gl.TEXTURE_2D,
    gl.TEXTURE_MIN_FILTER,
    mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
  );
  if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
  return gl.getError() === gl.NO_ERROR;
}

let probe: CanvasRenderingContext2D | null = null;

function premultiplied(color: string): [number, number, number, number] {
  probe ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!probe) return [0, 0, 0, 0];
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = color;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
  const alpha = a / 255;
  return [(r / 255) * alpha, (g / 255) * alpha, (b / 255) * alpha, alpha];
}

function resolveColors(root: HTMLElement, colors: ShaderColors) {
  const values: Record<string, number[]> = {};
  const names = Object.keys(colors);
  if (!names.length) return values;
  const rootStyle = getComputedStyle(root);
  const swatches = names.map((name) => {
    const swatch = document.createElement("span");
    swatch.style.display = "none";
    // Registered custom properties may not inherit, so copy the root's values.
    for (const [, property] of colors[name].matchAll(VAR_NAME))
      swatch.style.setProperty(property, rootStyle.getPropertyValue(property));
    swatch.style.color = colors[name];
    return swatch;
  });
  root.append(...swatches);
  names.forEach((name, i) => {
    const swatch = swatches[i];
    values[name] = swatch.style.color
      ? premultiplied(getComputedStyle(swatch).color)
      : [0, 0, 0, 0];
    swatch.remove();
  });
  return values;
}

const fontWatchers = new Set<() => void>();

function watchFonts(repaint: () => void) {
  if (!fontWatchers.size) document.fonts?.addEventListener("loadingdone", repaintAll);
  fontWatchers.add(repaint);
  return () => {
    fontWatchers.delete(repaint);
    if (!fontWatchers.size) document.fonts?.removeEventListener("loadingdone", repaintAll);
  };
}

function repaintAll() {
  for (const repaint of fontWatchers) repaint();
}

const resized = new WeakMap<Element, () => void>();
const intersected = new WeakMap<Element, (visible: boolean) => void>();
const themed = new Map<Element, () => void>();
let resizeObserver: ResizeObserver | undefined;
let intersectionObserver: IntersectionObserver | undefined;
let themeObserver: MutationObserver | undefined;

function watchSize(element: Element, onResize: () => void) {
  resizeObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) resized.get(entry.target)?.();
  });
  resized.set(element, onResize);
  resizeObserver.observe(element);
  return () => {
    resizeObserver?.unobserve(element);
    resized.delete(element);
  };
}

function watch(
  element: Element,
  onResize: () => void,
  onVisible: (visible: boolean) => void,
  onTheme: () => void,
) {
  intersectionObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) intersected.get(entry.target)?.(entry.isIntersecting);
    },
    { rootMargin: "200px" },
  );
  // A class or style change on the element or any ancestor can change the
  // colors and fonts it inherits, so watch the whole chain.
  themeObserver ??= new MutationObserver((records) => {
    const targets = new Set(records.map((record) => record.target));
    for (const [surface, update] of themed) {
      for (const target of targets) {
        if (target.contains(surface)) {
          update();
          break;
        }
      }
    }
  });
  const unwatchSize = watchSize(element, onResize);
  intersected.set(element, onVisible);
  themed.set(element, onTheme);
  intersectionObserver.observe(element);
  for (let node: Element | null = element; node; node = node.parentElement) {
    themeObserver.observe(node, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
  }
  return () => {
    unwatchSize();
    intersectionObserver?.unobserve(element);
    themed.delete(element);
    if (!themed.size) themeObserver?.disconnect();
  };
}

const FADE = "transition-opacity duration-500 motion-reduce:transition-none";

function LoadingPulse({ active }: { active: boolean }) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0", FADE, !active && "opacity-0")}
    >
      <div className="size-full bg-current/10 motion-safe:animate-pulse" />
    </div>
  );
}

function EffectCanvas({
  ref,
  shown,
  className,
}: {
  ref: Ref<HTMLCanvasElement>;
  shown: boolean;
  className?: string;
}) {
  return (
    <canvas
      ref={ref}
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 size-full",
        FADE,
        !shown && "opacity-0",
        className,
      )}
    />
  );
}

type Change = "uniforms" | "colors" | "source";

interface DrawOptions {
  fragment: string;
  uniforms: ShaderUniforms;
  colors: ShaderColors;
  intro: number;
  /** Fraction of the device pixel size to draw at, from 0.25 to 1. */
  detail?: number;
  paint?: ShaderPainter;
  paintKey?: string;
  /** The element `paint` draws. Its text color sets `uInk`, and a change in its size repaints. */
  sourceRef?: RefObject<HTMLElement | null>;
}

/**
 * Draws `mediaRef`'s image or video through the fragment into `canvasRef`, or,
 * without `mediaRef`, a canvas that `paint` fills. Returns the loading status.
 */
function useShaderDraw(
  rootRef: RefObject<HTMLDivElement | null>,
  canvasRef: RefObject<HTMLCanvasElement | null>,
  mediaRef: RefObject<HTMLImageElement | HTMLVideoElement | null> | null,
  { fragment, uniforms, colors, intro, detail = 1, paint, paintKey = "", sourceRef }: DrawOptions,
) {
  const uniformsRef = useRef(uniforms);
  const colorsRef = useRef(colors);
  const paintRef = useRef(paint);
  const refreshRef = useRef<(change: Change) => void>(() => {});
  const [status, setStatus] = useState<Status>("loading");
  const uniformsKey = JSON.stringify(uniforms);
  const colorsKey = JSON.stringify(colors);

  useEffect(() => {
    const root = rootRef.current;
    const el: MediaElement | null = mediaRef ? mediaRef.current : document.createElement("canvas");
    const canvas = canvasRef.current;
    const output = canvas?.getContext("2d");
    if (!root || !el || !canvas || !output) return;

    const video = el instanceof HTMLVideoElement ? el : null;
    const image = el instanceof HTMLImageElement ? el : null;
    const source = el instanceof HTMLCanvasElement ? el : null;
    const timed = USES_TIME.test(fragment);
    const mipmap = USES_LOD.test(fragment);
    let owner: Renderer | null = null;
    let texture: WebGLTexture | null = null;
    let decoded = false;
    let blocked = false;
    let visible = false;
    let dirty = true;
    let stale = true;
    let shown: Status = "loading";
    let dpr = 1;
    let ink = [0, 0, 0, 1];
    let paper = [1, 1, 1, 1];
    let introStart = -1;
    let introDone = !(intro > 0);
    let custom: Record<string, number[]> = {};
    let stopFrame: (() => void) | null = null;
    let retry = 0;

    const show = (next: Status) => {
      if (shown === next) return;
      shown = next;
      setStatus(next);
    };

    const readColors = () => {
      const style = getComputedStyle(root);
      ink = premultiplied(getComputedStyle(sourceRef?.current ?? root).color);
      paper = premultiplied(style.backgroundColor);
      custom = resolveColors(root, colorsRef.current);
    };

    const release = () => {
      if (owner && texture) owner.gl.deleteTexture(texture);
      owner = null;
      texture = null;
      stale = true;
    };

    const showPlain = () => {
      blocked = true;
      release();
      show("plain");
      syncPlayback();
    };

    const draw = () => {
      if (blocked || (video && video.readyState < 2)) return;
      const r = getRenderer();
      const program = r && getProgram(r, fragment);
      if (!r || !program) return showPlain();
      if (program.pending) {
        // Still compiling: try again next frame unless a running loop will. One retry at a time.
        if (!stopFrame && !retry)
          retry = requestAnimationFrame(() => {
            retry = 0;
            if (!cancelled) request();
          });
        return;
      }
      if (owner !== r) {
        release();
        owner = r;
      }
      if (stale) {
        texture ??= r.gl.createTexture();
        if (!texture || !uploadTexture(r.gl, texture, el, mipmap)) return showPlain();
        stale = false;
      }

      const still = prefersReducedMotion();
      const moving = timed && !still;
      const now = performance.now();
      if (introStart < 0) introStart = now;
      const progress = introDone || still ? 1 : Math.min(1, (now - introStart) / (intro * 1000));
      render(r, program, texture, output, {
        uRes: [canvas.width, canvas.height],
        uImageRes: mediaSize(el),
        uDpr: dpr,
        uTime: moving ? clock : 0,
        uMotion: moving ? 1 : 0,
        uIntro: progress,
        uInk: ink,
        uPaper: paper,
        ...uniformsRef.current,
        ...custom,
      });
      dirty = false;
      show("ready");
      if (progress === 1 && !introDone) {
        introDone = true;
        syncPlayback();
      }
    };

    const syncPlayback = () => {
      const still = prefersReducedMotion();
      if (video) {
        if (visible && !still) void video.play().catch(() => {});
        else video.pause();
      }
      const loop = (timed || video || !introDone) && visible && decoded && !blocked && !still;
      if (loop && !stopFrame) {
        stopFrame = watchFrame(() => {
          if (video) stale = true;
          draw();
        });
      } else if (!loop && stopFrame) {
        stopFrame();
        stopFrame = null;
      }
    };

    const request = () => {
      dirty = true;
      syncPlayback();
      if (decoded && visible && !stopFrame) draw();
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      const area = Math.max(1, rect.width * rect.height);
      const definition = Math.min(1, Math.max(0.25, detail));
      dpr =
        Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / area)) * definition;
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      if (source) repaint();
      else request();
    };

    let painted = "";
    const sourceSize = () => {
      const rect = (sourceRef?.current ?? root).getBoundingClientRect();
      return `${rect.width}x${rect.height}`;
    };

    const repaint = () => {
      if (!source) return;
      painted = sourceSize();
      source.width = canvas.width;
      source.height = canvas.height;
      const context = source.getContext("2d");
      if (!context) return showPlain();
      context.clearRect(0, 0, source.width, source.height);
      paintRef.current?.(context, dpr);
      decoded = true;
      stale = true;
      request();
    };

    const onVisible = (next: boolean) => {
      visible = next;
      if (visible && dirty) request();
      else syncPlayback();
    };

    const onTheme = () => {
      readColors();
      if (source) repaint();
      else request();
    };
    refreshRef.current = (change) => {
      if (change === "colors") onTheme();
      else if (change === "source") onTheme();
      else request();
    };

    let cancelled = false;
    const onLoad = () => {
      decoded = false;
      blocked = false;
      release();
      const finish = () => {
        if (cancelled || !mediaSize(el)[0]) return;
        decoded = true;
        request();
      };
      if (image) {
        image
          .decode()
          .catch(() => {})
          .then(finish);
      } else finish();
    };

    const onFail = () => {
      decoded = false;
      dirty = true;
      release();
      // A CORS failure reloads the media without crossOrigin, so keep loading.
      if (!(el as HTMLImageElement | HTMLVideoElement).crossOrigin) show("plain");
      syncPlayback();
    };

    const r = getRenderer();
    if (!r) show("plain");
    // Start compiling now, so the program is ready by the time the image has loaded. Without
    // background compiling, the first draw compiles it instead, so off-screen surfaces never wait.
    else if (r.parallel) getProgram(r, fragment);
    readColors();
    resize();
    const unwatchFonts = source ? watchFonts(repaint) : () => {};
    if (source) repaint();
    else {
      el.addEventListener(video ? "loadeddata" : "load", onLoad);
      el.addEventListener("error", onFail);
      // Media that failed before hydration never fires error again, so replay it.
      if ((image?.complete && !image.naturalWidth) || video?.error)
        el.dispatchEvent(new Event("error"));
      else if (image?.complete || (video && video.readyState >= 2)) onLoad();
    }
    surfaces.add(request);
    motionWatchers.add(request);
    const unwatch = watch(root, resize, onVisible, onTheme);
    const sourceEl = source ? sourceRef?.current : null;
    const unwatchSource =
      sourceEl && sourceEl !== root
        ? watchSize(sourceEl, () => {
            if (sourceSize() !== painted) repaint();
          })
        : () => {};

    return () => {
      cancelled = true;
      cancelAnimationFrame(retry);
      refreshRef.current = () => {};
      stopFrame?.();
      video?.pause();
      el.removeEventListener(video ? "loadeddata" : "load", onLoad);
      el.removeEventListener("error", onFail);
      surfaces.delete(request);
      motionWatchers.delete(request);
      unwatchFonts();
      unwatch();
      unwatchSource();
      release();
      setStatus("loading");
    };
  }, [fragment, rootRef, canvasRef, mediaRef, intro, detail, sourceRef]);

  useEffect(() => {
    uniformsRef.current = JSON.parse(uniformsKey) as ShaderUniforms;
    refreshRef.current("uniforms");
  }, [uniformsKey]);

  useEffect(() => {
    colorsRef.current = JSON.parse(colorsKey) as ShaderColors;
    refreshRef.current("colors");
  }, [colorsKey]);

  useEffect(() => {
    paintRef.current = paint;
  });

  useEffect(() => {
    if (paintKey !== undefined) refreshRef.current("source");
  }, [paintKey]);

  return status;
}

/**
 * Draws an image or video through a fragment shader. The media element stays in
 * the layout, carries the text alternative, and is what people see without WebGL2.
 */
export default function ShaderSurface({
  src,
  fragment,
  uniforms = NO_UNIFORMS,
  colors = NO_COLORS,
  intro = 0,
  media = "image",
  className,
  imgClassName,
  alt = "",
  loading = "lazy",
  decoding = "async",
  onError,
  ...imgProps
}: ShaderSurfaceProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [plainSrc, setPlainSrc] = useState<string | null>(null);
  const cors = plainSrc !== src;
  const isVideo = media === "video";
  const status = useShaderDraw(rootRef, canvasRef, isVideo ? videoRef : imgRef, {
    fragment,
    uniforms,
    colors,
    intro,
  });

  useEffect(() => {
    // Changing crossOrigin alone does not restart a video's load.
    if (!cors) videoRef.current?.load();
  }, [cors]);

  const mediaClassName = cn(
    "block size-full object-cover",
    status !== "plain" && "opacity-0",
    imgClassName,
  );
  const { srcSet, sizes, ...shared } = imgProps;
  const fallBack = (event: SyntheticEvent<HTMLImageElement | HTMLVideoElement>) => {
    if (cors) setPlainSrc(src);
    onError?.(event);
  };

  return (
    <div
      ref={rootRef}
      aria-busy={status === "loading" || undefined}
      className={cn("relative overflow-hidden", className)}
    >
      {isVideo ? (
        <video
          ref={videoRef}
          src={src}
          muted
          playsInline
          loop
          preload="auto"
          {...(shared as VideoHTMLAttributes<HTMLVideoElement>)}
          aria-label={alt || undefined}
          className={mediaClassName}
          crossOrigin={cors ? "anonymous" : undefined}
          onError={fallBack}
        />
      ) : (
        // biome-ignore lint/performance/noImgElement: the shader samples this element directly
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={loading}
          decoding={decoding}
          className={mediaClassName}
          srcSet={srcSet}
          sizes={sizes}
          {...shared}
          crossOrigin={cors ? "anonymous" : undefined}
          onError={fallBack}
        />
      )}
      <LoadingPulse active={status === "loading"} />
      <EffectCanvas ref={canvasRef} shown={status === "ready"} />
    </div>
  );
}

export interface ShaderCanvasProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "color"> {
  /** GLSL ES 3.0 body, as for `ShaderSurface`. `uImage` is the painted canvas. */
  fragment: string;
  uniforms?: ShaderUniforms;
  colors?: ShaderColors;
  intro?: number;
  /**
   * Fraction of the device pixel size to draw at, from 0.25 to 1. The canvas
   * still fills the element, so a soft effect can draw smaller.
   */
  detail?: number;
  /** Fills the canvas the shader samples. Runs again on resize, theme change, font load, and `paintKey` change. */
  paint: ShaderPainter;
  /** Change it to repaint the source without touching anything else. */
  paintKey?: string;
  /**
   * The element `paint` draws, such as a text label. Its text color sets `uInk`
   * (the root's background still sets `uPaper`), and a change in its size
   * repaints the source. Defaults to the root.
   */
  sourceRef?: RefObject<HTMLElement | null>;
  /** The real content: the layout and accessible element, drawn above the effect. */
  children: ReactNode;
}

/**
 * Draws a canvas that `paint` fills through a fragment shader, behind its
 * children. Without WebGL2 only the children show.
 */
export function ShaderCanvas({
  fragment,
  uniforms = NO_UNIFORMS,
  colors = NO_COLORS,
  intro = 0,
  detail = 1,
  paint,
  paintKey = "",
  sourceRef,
  className,
  children,
  ...props
}: ShaderCanvasProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const status = useShaderDraw(rootRef, canvasRef, null, {
    fragment,
    uniforms,
    colors,
    intro,
    detail,
    paint,
    paintKey,
    sourceRef,
  });

  return (
    <div ref={rootRef} {...props} className={cn("relative isolate", className)}>
      <EffectCanvas ref={canvasRef} shown={status === "ready"} className="-z-10" />
      {children}
    </div>
  );
}
