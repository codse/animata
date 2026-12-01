"use client";

import { cn } from "@/lib/utils";

import ShaderSurface, { type ShaderSurfaceProps } from "./shader-surface";

const PATTERNS = {
  dots: { id: 0, angle: 45 },
  lines: { id: 1, angle: 0 },
  waves: { id: 2, angle: 0 },
  cross: { id: 3, angle: 45 },
} as const;

export type HalftonePattern = keyof typeof PATTERNS;

export interface HalftoneImageProps extends Omit<ShaderSurfaceProps, "fragment" | "uniforms"> {
  /** Screen shape. */
  pattern?: HalftonePattern;
  /** Screen period in CSS pixels. */
  size?: number;
  /** Screen angle in degrees. Defaults to 45 for dots and cross, 0 for lines and waves. */
  angle?: number;
  /** Tone contrast around mid-grey. 1 keeps the photo's tones. */
  contrast?: number;
}

const FRAGMENT = `
uniform float uSize;
uniform float uAngle;
uniform float uPattern;
uniform float uContrast;

mat2 rotation(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, s, -s, c);
}

float darkness(vec2 frag) {
  return inkAmount(texture(uImage, imageUv(frag)).rgb, uContrast);
}

float dotArea(float r) {
  if (r <= 0.5) return 3.14159265 * r * r;
  float overhang = r * r * acos(0.5 / r) - 0.5 * sqrt(r * r - 0.25);
  return 3.14159265 * r * r - 4.0 * overhang;
}

float dotRadius(float coverage) {
  if (coverage <= 0.78539816) return sqrt(coverage / 3.14159265);
  float lo = 0.5;
  float hi = 0.70710678;
  for (int i = 0; i < 12; i++) {
    float mid = 0.5 * (lo + hi);
    if (dotArea(mid) < coverage) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

float line(float y, float halfWidth) {
  float d = abs(fract(y) - 0.5);
  float aa = fwidth(y) * 0.75;
  return 1.0 - smoothstep(halfWidth - aa, halfWidth + aa, d);
}

// Intro: the picture develops from the top down as uIntro runs from 0 to 1.
float develop(vec2 frag) {
  float y = 1.0 - frag.y / uRes.y;
  return smoothstep(y, y + 0.35, uIntro * 1.35);
}

void main() {
  float cell = uSize * uDpr;
  vec2 frag = gl_FragCoord.xy;
  mat2 toScreen = rotation(uAngle);
  vec2 p = toScreen * frag / cell;
  int pattern = int(uPattern + 0.5);
  float ink;

  if (pattern == 0) {
    vec2 center = transpose(toScreen) * ((floor(p) + 0.5) * cell);
    float radius = dotRadius(darkness(center));
    float d = length(fract(p) - 0.5);
    float aa = fwidth(p.x) * 0.5;
    ink = 1.0 - smoothstep(radius - aa, radius + aa, d);
  } else if (pattern == 3) {
    float halfWidth = (1.0 - sqrt(1.0 - darkness(frag))) * 0.5;
    vec2 q = rotation(1.5708) * p;
    ink = max(line(p.y, halfWidth), line(q.y, halfWidth));
  } else {
    float wave = pattern == 2 ? sin(p.x * 1.1) * 0.45 : 0.0;
    ink = line(p.y + wave, darkness(frag) * 0.5);
  }

  outColor = mix(uPaper, uInk, ink * develop(frag));
}
`;

export default function HalftoneImage({
  pattern = "dots",
  size = 8,
  angle,
  contrast = 1,
  intro = 1.2,
  className,
  ...props
}: HalftoneImageProps) {
  const screen = PATTERNS[pattern];
  return (
    <ShaderSurface
      {...props}
      intro={intro}
      fragment={FRAGMENT}
      uniforms={{
        uSize: Math.max(2, size),
        uAngle: ((angle ?? screen.angle) * Math.PI) / 180,
        uPattern: screen.id,
        uContrast: contrast,
      }}
      className={cn("bg-background text-foreground", className)}
    />
  );
}
