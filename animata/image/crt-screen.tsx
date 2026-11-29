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
}

const FRAGMENT = `
uniform float uMask;
uniform float uScanline;
uniform float uCurvature;
uniform float uGlow;
uniform float uLine;

const float kMask = 0.42;

vec3 glassColor() {
  return uPaper.a > 0.0 ? uPaper.rgb / max(uPaper.a, 0.001) : vec3(0.027, 0.031, 0.047);
}

vec3 tintColor() {
  return uInk.a > 0.0 ? uInk.rgb / max(uInk.a, 0.001) : vec3(1.0);
}

vec2 barrel(vec2 uv) {
  vec2 c = uv * 2.0 - 1.0;
  c *= 1.0 + uCurvature * dot(c, c);
  c /= 1.0 + uCurvature * 2.0;
  return c * 0.5 + 0.5;
}

vec3 tap(vec2 frag) {
  return texture(uImage, imageUv(frag)).rgb;
}

vec3 converged(vec2 frag) {
  float shift = 0.75;
  return vec3(
    tap(frag + vec2(shift, 0.0)).r,
    tap(frag).g,
    tap(frag - vec2(shift, 0.0)).b
  );
}

vec3 oneHot(float stripe) {
  return vec3(
    1.0 - step(0.5, stripe),
    step(0.5, stripe) * (1.0 - step(1.5, stripe)),
    step(1.5, stripe)
  );
}

vec3 phosphor(vec2 frag) {
  float px = floor(frag.x);
  float py = floor(frag.y);
  int kind = int(uMask + 0.5);
  float row = floor(py / 3.0);
  float x = px + (kind == 0 ? 0.0 : mod(row, 2.0) * 1.5);
  vec3 weights = mix(vec3(1.0), oneHot(mod(floor(x), 3.0)) * 3.0, kMask);
  if (kind == 2) {
    vec2 local = vec2(mod(x, 3.0), mod(py, 4.0));
    float disk = step(length(local - vec2(1.0, 2.0)), 1.2);
    weights = mix(vec3(1.0), weights, disk);
  }
  return weights;
}

float beamMean(float linePx, float sigma) {
  float sum = 0.0;
  float n = 0.0;
  for (int i = 0; i < 32; i++) {
    float p = float(i) + 0.5;
    if (p >= linePx) break;
    float d = abs(p - linePx * 0.5);
    sum += exp(-0.5 * (d / sigma) * (d / sigma));
    n += 1.0;
  }
  return sum / max(n, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 curved = barrel(uv);
  vec2 frag = curved * uRes;
  vec3 rgb = converged(frag) * phosphor(gl_FragCoord.xy);

  vec3 blurred = textureLod(uImage, imageUv(frag), 3.0).rgb;
  rgb += max(blurred - tap(frag), 0.0) * uGlow;

  float linePx = max(1.0, uLine * uDpr);
  float sigma = max(0.45, linePx * mix(0.16, 0.48, clamp(luma(rgb), 0.0, 1.0)));
  float dist = abs(mod(gl_FragCoord.y, linePx) - linePx * 0.5);
  float beam = exp(-0.5 * (dist / sigma) * (dist / sigma));
  float scan = mix(1.0, beam / beamMean(linePx, sigma), clamp(uScanline, 0.0, 1.0));
  rgb *= scan;

  rgb *= 1.0 + uMotion * 0.015 * sin(uTime * 50.0);
  float roll = fract(uv.y + uTime * 0.08 * uMotion);
  float band = uMotion * exp(-((roll - 0.5) / 0.09) * ((roll - 0.5) / 0.09)) * 0.05;
  rgb *= 1.0 + band;
  rgb *= tintColor();

  float radius = 0.16;
  vec2 q = abs(uv * 2.0 - 1.0) - (1.0 - radius);
  float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  float glass = 1.0 - smoothstep(-0.008, 0.02, sdf);
  outColor = vec4(mix(glassColor(), rgb, glass), 1.0);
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
  className,
  ...props
}: CrtScreenProps) {
  return (
    <ShaderSurface
      {...props}
      media={media}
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
