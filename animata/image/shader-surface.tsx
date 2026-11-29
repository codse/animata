"use client";

import { type ImgHTMLAttributes, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type ShaderUniforms = Record<string, number | readonly number[]>;

export interface ShaderSurfaceProps
  extends Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "crossOrigin"> {
  src: string;
  /**
   * GLSL ES 3.0 body. The prelude declares `uImage`, `uRes` (device px), `uDpr`,
   * `uInk` and `uPaper` (premultiplied RGBA from the element's `color` and
   * `background-color`), `outColor`, `luma()`, `imageUv()` (object-fit: cover) and
   * `inkAmount()`, which keeps photo tones whether the ink is darker or lighter than the paper.
   */
  fragment: string;
  uniforms?: ShaderUniforms;
  imgClassName?: string;
}

const NO_UNIFORMS: ShaderUniforms = {};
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
  locations: Map<string, WebGLUniformLocation | null>;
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
}

let renderer: Renderer | null | undefined;
const surfaces = new Set<() => void>();

function compile(gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  console.error(gl.getShaderInfoLog(shader));
  gl.deleteShader(shader);
  return null;
}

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
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return { program, locations: new Map() };
  console.error(gl.getProgramInfoLog(program));
  gl.deleteProgram(program);
  return null;
}

function getRenderer() {
  if (renderer !== undefined) return renderer;
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  renderer = gl ? { gl, canvas, programs: new Map() } : null;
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
  return r.programs.get(fragment) ?? null;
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

function fitTexture(gl: WebGL2RenderingContext, img: HTMLImageElement) {
  const limit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const scale = Math.min(1, limit / Math.max(img.naturalWidth, img.naturalHeight));
  if (scale === 1) return img;
  const canvas = document.createElement("canvas");
  canvas.width = Math.floor(img.naturalWidth * scale);
  canvas.height = Math.floor(img.naturalHeight * scale);
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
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

const resized = new WeakMap<Element, () => void>();
const intersected = new WeakMap<Element, (visible: boolean) => void>();
const themed = new Set<() => void>();
const restyled = new WeakMap<Element, () => void>();
let resizeObserver: ResizeObserver | undefined;
let intersectionObserver: IntersectionObserver | undefined;
let themeObserver: MutationObserver | undefined;

function watch(
  element: Element,
  onResize: () => void,
  onVisible: (visible: boolean) => void,
  onTheme: () => void,
) {
  resizeObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) resized.get(entry.target)?.();
  });
  intersectionObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) intersected.get(entry.target)?.(entry.isIntersecting);
    },
    { rootMargin: "200px" },
  );
  themeObserver ??= new MutationObserver((records) => {
    if (records.some((record) => record.target === document.documentElement)) {
      for (const update of themed) update();
      return;
    }
    for (const record of records) restyled.get(record.target as Element)?.();
  });
  if (!themed.size) {
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-theme"],
    });
  }
  resized.set(element, onResize);
  intersected.set(element, onVisible);
  restyled.set(element, onTheme);
  themed.add(onTheme);
  resizeObserver.observe(element);
  intersectionObserver.observe(element);
  themeObserver.observe(element, { attributes: true, attributeFilter: ["class", "style"] });
  return () => {
    resizeObserver?.unobserve(element);
    intersectionObserver?.unobserve(element);
    restyled.delete(element);
    themed.delete(onTheme);
    if (!themed.size) themeObserver?.disconnect();
  };
}

/**
 * Draws an image through a fragment shader. The `<img>` stays in the layout,
 * carries the alt text, and is what people see without WebGL2.
 */
export default function ShaderSurface({
  src,
  fragment,
  uniforms = NO_UNIFORMS,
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
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const uniformsRef = useRef(uniforms);
  const requestRef = useRef<() => void>(() => {});
  const [ready, setReady] = useState(false);
  const [plainSrc, setPlainSrc] = useState<string | null>(null);
  const cors = plainSrc !== src;
  const uniformsKey = JSON.stringify(uniforms);

  useEffect(() => {
    const root = rootRef.current;
    const img = imgRef.current;
    const canvas = canvasRef.current;
    const output = canvas?.getContext("2d");
    if (!root || !img || !canvas || !output) return;

    let owner: Renderer | null = null;
    let texture: WebGLTexture | null = null;
    let decoded = false;
    let blocked = false;
    let visible = false;
    let dirty = true;
    let dpr = 1;
    let ink = [0, 0, 0, 1];
    let paper = [1, 1, 1, 1];

    const readColors = () => {
      const style = getComputedStyle(root);
      ink = premultiplied(style.color);
      paper = premultiplied(style.backgroundColor);
    };

    const release = () => {
      if (owner && texture) owner.gl.deleteTexture(texture);
      owner = null;
      texture = null;
    };

    const draw = () => {
      if (blocked) return;
      const r = getRenderer();
      const program = r && getProgram(r, fragment);
      if (!r || !program) {
        setReady(false);
        return;
      }
      const { gl } = r;
      if (owner !== r) {
        release();
        owner = r;
        texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        const source = fitTexture(gl, img);
        try {
          if (source) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
        } catch {
          blocked = true;
        }
        if (!source) blocked = true;
        if (blocked || gl.getError() !== gl.NO_ERROR) {
          blocked = true;
          release();
          setReady(false);
          return;
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      }

      const { width, height } = canvas;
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
      gl.uniform2f(locate(r, program, "uRes"), width, height);
      gl.uniform2f(locate(r, program, "uImageRes"), img.naturalWidth, img.naturalHeight);
      gl.uniform1f(locate(r, program, "uDpr"), dpr);
      gl.uniform4fv(locate(r, program, "uInk"), ink);
      gl.uniform4fv(locate(r, program, "uPaper"), paper);
      for (const [name, value] of Object.entries(uniformsRef.current)) {
        setUniform(gl, locate(r, program, name), value);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      output.clearRect(0, 0, width, height);
      output.drawImage(r.canvas, 0, r.canvas.height - height, width, height, 0, 0, width, height);
      dirty = false;
      setReady(true);
    };

    const request = () => {
      dirty = true;
      if (decoded && visible) draw();
    };
    requestRef.current = request;

    const resize = () => {
      const rect = root.getBoundingClientRect();
      const area = Math.max(1, rect.width * rect.height);
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR, Math.sqrt(MAX_PIXELS / area));
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width === width && canvas.height === height) return;
      canvas.width = width;
      canvas.height = height;
      request();
    };

    const onVisible = (next: boolean) => {
      visible = next;
      if (visible && dirty) request();
    };

    const onTheme = () => {
      readColors();
      request();
    };

    let cancelled = false;
    const onLoad = () => {
      decoded = false;
      blocked = false;
      release();
      img
        .decode()
        .catch(() => {})
        .then(() => {
          if (cancelled || !img.naturalWidth) return;
          decoded = true;
          request();
        });
    };

    const onFail = () => {
      decoded = false;
      dirty = true;
      release();
      setReady(false);
    };

    readColors();
    resize();
    if (img.complete) onLoad();
    img.addEventListener("load", onLoad);
    img.addEventListener("error", onFail);
    surfaces.add(request);
    const unwatch = watch(root, resize, onVisible, onTheme);

    return () => {
      cancelled = true;
      requestRef.current = () => {};
      img.removeEventListener("load", onLoad);
      img.removeEventListener("error", onFail);
      surfaces.delete(request);
      unwatch();
      release();
      setReady(false);
    };
  }, [fragment]);

  useEffect(() => {
    uniformsRef.current = JSON.parse(uniformsKey);
    requestRef.current();
  }, [uniformsKey]);

  return (
    <div ref={rootRef} className={cn("relative overflow-hidden", className)}>
      {/* biome-ignore lint/performance/noImgElement: the shader samples this element directly */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        className={cn("block size-full object-cover", ready && "opacity-0", imgClassName)}
        {...imgProps}
        crossOrigin={cors ? "anonymous" : undefined}
        onError={(event) => {
          if (cors) setPlainSrc(src);
          onError?.(event);
        }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn("pointer-events-none absolute inset-0 size-full", !ready && "invisible")}
      />
    </div>
  );
}
