"use client";

import { cn } from "@/lib/utils";

import ShaderSurface, { type ShaderMedia, type ShaderSurfaceProps } from "./shader-surface";

const MASKS = {
  aperture: 0,
  slot: 1,
  dot: 2,
} as const;

export type CrtMask = keyof typeof MASKS;

export interface CrtScreenProps
  extends Omit<ShaderSurfaceProps, "fragment" | "uniforms" | "media"> {
  /** Phosphor arrangement. */
  mask?: CrtMask;
  /** How deep the dark gap between scanlines is. 0 is a flat picture. */
  scanline?: number;
  /** Barrel bend of the glass, from a flat panel to a bowed tube. */
  curvature?: number;
  /** How far bright areas bleed into their neighbors. */
  glow?: number;
  /** Scanline pitch in CSS pixels. */
  lineHeight?: number;
  /** Still image or looping video. */
  media?: ShaderMedia;
  /** Seconds the tube takes to power on, opening from a bright line. 0 skips it. */
  intro?: number;
}

const FRAGMENT = `
uniform float uMask;
uniform float uScanline;
uniform float uCurvature;
uniform float uGlow;
uniform float uLine;

const float kMask = 0.55;
const float kConverge = 0.8;

vec3 glassColor() {
  return uPaper.a > 0.0 ? uPaper.rgb / max(uPaper.a, 0.001) : vec3(0.027, 0.031, 0.047);
}

vec3 tintColor() {
  return uInk.a > 0.0 ? uInk.rgb / max(uInk.a, 0.001) : vec3(1.0);
}

vec3 toLinear(vec3 c) {
  return pow(max(c, 0.0), vec3(2.2));
}

vec3 toDisplay(vec3 c) {
  return pow(max(c, 0.0), vec3(1.0 / 2.2));
}

vec3 tap(vec2 frag) {
  return texture(uImage, imageUv(frag)).rgb;
}

vec3 converged(vec2 frag) {
  float shift = kConverge;
  return toLinear(vec3(
    tap(frag + vec2(shift, 0.0)).r,
    tap(frag).g,
    tap(frag - vec2(shift, 0.0)).b
  ));
}

vec3 beam(vec3 color, float dist) {
  vec3 width = mix(vec3(0.14), vec3(0.34), sqrt(clamp(color, 0.0, 1.0)));
  vec3 d = dist / width;
  return color * exp(-0.5 * d * d) / (width * 2.5066);
}

vec3 oneHot(float stripe) {
  return vec3(
    1.0 - step(0.5, stripe),
    step(0.5, stripe) * (1.0 - step(1.5, stripe)),
    step(1.5, stripe)
  );
}

vec3 phosphor(vec2 frag) {
  float s = max(1.0, floor(uDpr + 0.5));
  vec2 px = floor(frag);
  int kind = int(uMask + 0.5);

  if (kind == 2) {
    float pitch = 3.0 * s;
    float rowH = floor(pitch * 0.866 + 0.5);
    float row = floor(px.y / rowH);
    float xs = (px.x + 0.5) / pitch + 0.5 * mod(row, 2.0);
    vec2 local = vec2((fract(xs) - 0.5) * pitch, (px.y + 0.5) - (row + 0.5) * rowH);
    float radius = 0.5 * rowH + 0.25;
    float disk = 1.0 - smoothstep(radius - 0.5, radius + 0.5, length(local));
    // Mean lit area per channel. uDpr is capped at 2, so s is only ever 1 or 2.
    vec3 cover = s < 1.5 ? vec3(0.3218, 0.3472, 0.242) : vec3(0.2239, 0.3333, 0.2239);
    vec3 lit = oneHot(floor(fract(xs) * 3.0)) * disk / cover;
    return mix(vec3(1.0), lit, kMask);
  }

  float x = px.x;
  float slot = 1.0;
  if (kind == 1) {
    float rowH = 4.0 * s;
    float row = floor(px.y / rowH);
    x += mod(row, 2.0) * floor(1.5 * s + 0.5);
    float gap = step(rowH - s, mod(px.y, rowH));
    slot = mix(1.0, mix(1.0, 0.3, gap) / (1.0 - 0.7 * s / rowH), kMask);
  }
  vec3 stripes = mix(vec3(1.0), oneHot(mod(floor(x / s), 3.0)) * 3.0, kMask);
  return stripes * slot;
}

float soft2() {
  return 4.0 / uRes.y;
}

float roundedBox(vec2 p, float radius) {
  vec2 q = abs(p) - (1.0 - radius);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 c = uv * 2.0 - 1.0;
  c *= 1.0 + uCurvature * dot(c, c);
  vec2 q = c * 0.5 + 0.5;
  vec2 frag = q * uRes;

  float linePx = max(1.0, uLine * uDpr);
  float pos = frag.y / linePx - 0.5;
  float line = floor(pos);
  float f = pos - line;
  vec3 scan = vec3(0.0);
  for (int k = -1; k <= 2; k++) {
    float center = (line + float(k) + 0.5) * linePx;
    scan += beam(converged(vec2(frag.x, center)), abs(f - float(k)));
  }
  vec3 rgb = mix(converged(frag), scan, clamp(uScanline, 0.0, 1.0));
  rgb *= phosphor(gl_FragCoord.xy);

  vec2 blurUv = imageUv(frag);
  vec3 halo = toLinear(0.5 * (textureLod(uImage, blurUv, 3.0).rgb + textureLod(uImage, blurUv, 5.0).rgb));
  float diffuse = 0.3 * uGlow;
  rgb = rgb * (1.0 - diffuse) + halo * diffuse;
  rgb += max(halo - 0.25, 0.0) * uGlow * 2.0;

  float vignette = pow(clamp(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), 0.0, 1.0), 0.12);
  rgb *= vignette * 1.1;

  rgb *= 1.0 + uMotion * 0.015 * sin(uTime * 50.0);
  float roll = fract(q.y + uTime * 0.08 * uMotion);
  float band = uMotion * exp(-((roll - 0.5) / 0.09) * ((roll - 0.5) / 0.09)) * 0.12;
  rgb *= 1.0 + band;
  vec3 tint = toLinear(tintColor());
  float tinted = smoothstep(0.02, 0.2, (max(tint.r, max(tint.g, tint.b)) - min(tint.r, min(tint.g, tint.b))));
  rgb = mix(rgb, vec3(luma(rgb)), tinted) * tint;

  // Power-on: the picture opens from a bright line across the middle, then settles.
  float on = 1.0 - pow(1.0 - uIntro, 3.0);
  float open = smoothstep(0.0, 0.55, on);
  float lineGlow = 1.0 - smoothstep(0.0, 0.18, on);
  float shown = 1.0 - smoothstep(open - soft2(), open + soft2(), abs(c.y));
  rgb = rgb * shown * (1.0 + 2.5 * (1.0 - on)) + vec3(0.9, 0.95, 1.0) * lineGlow * exp(-abs(c.y) * 40.0);

  float radius = 0.05 + uCurvature * 0.6;
  float soft = 3.0 / min(uRes.x, uRes.y);
  float sdf = roundedBox(c, radius);
  float tube = 1.0 - smoothstep(-soft, soft, sdf);
  float rim = 1.0 - smoothstep(0.0, 0.06, -sdf);
  rgb *= 1.0 - 0.45 * rim;

  vec3 glass = glassColor() + toDisplay(halo) * 0.06 * uGlow * (1.0 - smoothstep(0.0, 0.08, sdf));
  float sheen = 0.04 * (1.0 - smoothstep(0.0, 0.9, length(c - vec2(-0.75, 0.8))));
  outColor = vec4(mix(glass, toDisplay(rgb) + sheen, tube), 1.0);
}
`;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function CrtScreen({
  mask = "aperture",
  scanline = 0.5,
  curvature = 0.12,
  glow = 0.35,
  lineHeight = 3,
  media = "image",
  intro = 1.1,
  className,
  ...props
}: CrtScreenProps) {
  return (
    <ShaderSurface
      {...props}
      media={media}
      intro={intro}
      fragment={FRAGMENT}
      uniforms={{
        uMask: MASKS[mask],
        uScanline: clamp(scanline, 0, 1),
        uCurvature: clamp(curvature, 0, 0.3),
        uGlow: clamp(glow, 0, 1),
        uLine: Math.max(1, lineHeight),
      }}
      className={cn("bg-[#07080c] text-white", className)}
    />
  );
}
