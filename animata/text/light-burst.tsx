"use client";

import { type HTMLAttributes, type PointerEvent, useEffect, useRef, useState } from "react";

import { ShaderCanvas, type ShaderPainter } from "@/animata/image/shader-surface";
import { cn } from "@/lib/utils";

type Point = readonly [number, number];

const CENTER: Point = [0.5, 0.5];
/** How quickly the burst center catches up with the pointer, per second. */
const FOLLOW = 6;

export interface LightBurstProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  /** The words that burst with light. Keep it short, like a logo or one line. */
  text: string;
  /** How far the light streaks out from the text, from 0 to 1. */
  spread?: number;
  /** How many rays the light breaks into around the circle. */
  rays?: number;
  /** How far red, green, and blue split apart along each streak, from 0 to 1. */
  aberration?: number;
  /** Let the burst center follow the pointer, and drift back to the middle when it leaves. */
  pointer?: boolean;
  textClassName?: string;
}

const FRAGMENT = `
uniform float uSpread;
uniform float uRays;
uniform float uAberration;
uniform vec2 uFrom;
uniform vec2 uTo;
uniform float uSince;

const float FOLLOW = ${FOLLOW.toFixed(1)};
const float TAU = 6.28318530718;
const int STEPS = 16;

float hash(float n) {
  return fract(sin(n * 12.9898) * 43758.5453);
}

// Value noise around the circle that wraps after uRays cells and changes slowly in time.
float rayNoise(float x, float t) {
  float count = max(floor(uRays + 0.5), 1.0);
  float cell = floor(x);
  float f = smoothstep(0.0, 1.0, fract(x));
  float a = mod(cell, count);
  float b = mod(cell + 1.0, count);
  float tick = floor(t);
  float g = smoothstep(0.0, 1.0, fract(t));
  float now = mix(hash(a + tick * 101.0), hash(b + tick * 101.0), f);
  float next = mix(hash(a + (tick + 1.0) * 101.0), hash(b + (tick + 1.0) * 101.0), f);
  return mix(now, next, g);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float settle = uMotion > 0.5 ? exp(-max(uTime - uSince, 0.0) * FOLLOW) : 0.0;
  vec2 at = mix(uTo, uFrom, settle);
  vec2 center = vec2(at.x, 1.0 - at.y);

  vec3 ink = uInk.a > 0.0 ? uInk.rgb / uInk.a : vec3(0.0);
  float inkL = luma(ink);
  float paperL = uPaper.a > 0.0 ? luma(uPaper.rgb / uPaper.a) : 1.0 - step(0.5, inkL);
  // Light text adds light. Dark text on a light background casts colored shade instead.
  float glows = step(paperL, inkL);
  vec3 tone = mix(1.0 - ink, ink, glows);

  float grow = 1.0 - pow(1.0 - uIntro, 3.0);
  float spread = uSpread * grow;
  float split = 0.3 * uAberration * grow;

  vec3 light = vec3(0.0);
  float total = 0.0;
  // A per-pixel offset turns the banding between steps into fine grain.
  float jitter = hash(dot(gl_FragCoord.xy, vec2(0.7548, 0.5698)));
  for (int i = 0; i < STEPS; i++) {
    float k = (float(i) + jitter) / float(STEPS);
    float s = 1.0 - spread * k;
    float w = exp(-3.0 * k);
    vec2 d = uv - center;
    vec4 r = texture(uImage, center + d * s * (1.0 + split * k));
    vec4 g = texture(uImage, center + d * s);
    vec4 b = texture(uImage, center + d * s * (1.0 - split * k));
    vec3 lit = mix(vec3(r.a, g.a, b.a) - vec3(luma(r.rgb), luma(g.rgb), luma(b.rgb)),
                   vec3(luma(r.rgb), luma(g.rgb), luma(b.rgb)), glows);
    light += w * smoothstep(0.35, 1.0, lit);
    total += w;
  }
  light /= total;

  vec2 px = (uv - center) * uRes;
  float angle = atan(px.y, px.x) / TAU + 0.5;
  float t = uTime * uMotion;
  float mask = pow(rayNoise(angle * floor(uRays + 0.5) + t * 0.2, t * 0.35), 2.5);
  vec3 amount = clamp(light * mask * 2.2, 0.0, 1.0) * tone;

  float alpha = max(amount.r, max(amount.g, amount.b));
  vec3 paper = uPaper.a > 0.0 ? uPaper.rgb / uPaper.a : vec3(1.0);
  vec3 shade = paper * (alpha - amount);
  outColor = vec4(mix(shade, amount, glows), alpha);
}
`;

interface Glide {
  from: Point;
  to: Point;
  since: number;
}

const now = () => performance.now() / 1000;

const PRESERVES_SPACES = new Set(["pre", "pre-wrap", "break-spaces"]);

/** The text as the label renders it: its white space handling, then its text-transform. */
function renderedText(text: string, style: CSSStyleDeclaration) {
  const spaced = PRESERVES_SPACES.has(style.whiteSpace) ? text : text.replace(/\s+/g, " ").trim();
  const transform = style.textTransform;
  if (transform === "uppercase") return spaced.toUpperCase();
  if (transform === "lowercase") return spaced.toLowerCase();
  if (transform === "capitalize") {
    return spaced.replace(/(^|\s)([^\p{L}\p{N}\s]*)(\p{L})/gu, (_, space, lead, letter) => {
      return space + lead + letter.toUpperCase();
    });
  }
  return spaced;
}

export default function LightBurst({
  text,
  spread = 0.6,
  rays = 40,
  aberration = 0.5,
  pointer = true,
  className,
  textClassName,
  onPointerMove,
  onPointerLeave,
  ...props
}: LightBurstProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const glideRef = useRef<Glide>({ from: CENTER, to: CENTER, since: -100 });
  const queued = useRef(0);
  const [glide, setGlide] = useState<Glide>(glideRef.current);

  useEffect(() => () => cancelAnimationFrame(queued.current), []);

  const glideTo = (to: Point) => {
    const previous = glideRef.current;
    const time = now();
    const left = Math.exp(-Math.max(0, time - previous.since) * FOLLOW);
    const from: Point = [
      previous.to[0] + (previous.from[0] - previous.to[0]) * left,
      previous.to[1] + (previous.from[1] - previous.to[1]) * left,
    ];
    glideRef.current = { from, to, since: time };
    if (queued.current) return;
    queued.current = requestAnimationFrame(() => {
      queued.current = 0;
      setGlide(glideRef.current);
    });
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(event);
    if (!pointer) return;
    const rect = event.currentTarget.getBoundingClientRect();
    glideTo([(event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height]);
  };

  const handlePointerLeave = (event: PointerEvent<HTMLDivElement>) => {
    onPointerLeave?.(event);
    if (pointer) glideTo(CENTER);
  };

  const paint: ShaderPainter = (context) => {
    const label = textRef.current;
    const frame = label?.parentElement?.getBoundingClientRect();
    if (!label || !frame?.width || !frame.height) return;
    const box = label.getBoundingClientRect();
    const style = getComputedStyle(label);
    const { canvas } = context;
    context.setTransform(canvas.width / frame.width, 0, 0, canvas.height / frame.height, 0, 0);
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    if ("letterSpacing" in context && style.letterSpacing !== "normal") {
      context.letterSpacing = style.letterSpacing;
    }
    context.fillStyle = style.color;
    context.textBaseline = "alphabetic";
    const words = renderedText(text, style);
    const metrics = context.measureText(words);
    const ascent = metrics.fontBoundingBoxAscent;
    const height = ascent + metrics.fontBoundingBoxDescent;
    context.fillText(
      words,
      box.left - frame.left,
      box.top - frame.top + (box.height - height) / 2 + ascent,
    );
  };

  return (
    <ShaderCanvas
      {...props}
      fragment={FRAGMENT}
      intro={0.9}
      detail={0.5}
      paint={paint}
      paintKey={`${text}\n${className ?? ""}\n${textClassName ?? ""}`}
      sourceRef={textRef}
      uniforms={{
        uSpread: Math.min(Math.max(spread, 0), 1),
        uRays: Math.max(1, Math.round(rays)),
        uAberration: Math.min(Math.max(aberration, 0), 1),
        uFrom: glide.from,
        uTo: glide.to,
        uSince: glide.since,
      }}
      className={cn("flex items-center justify-center overflow-hidden", className)}
      onPointerMove={pointer || onPointerMove ? handlePointerMove : undefined}
      onPointerLeave={pointer || onPointerLeave ? handlePointerLeave : undefined}
    >
      <span ref={textRef} className={cn("whitespace-nowrap", textClassName)}>
        {text}
      </span>
    </ShaderCanvas>
  );
}
