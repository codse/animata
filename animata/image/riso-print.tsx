"use client";

import { cn } from "@/lib/utils";

import ShaderSurface, { type ShaderSurfaceProps } from "./shader-surface";

const SCREENS = {
  grain: 0,
  dots: 1,
} as const;

export type RisoScreen = keyof typeof SCREENS;

export type RisoInks =
  | readonly [string]
  | readonly [string, string]
  | readonly [string, string, string];

export interface RisoPrintProps
  extends Omit<ShaderSurfaceProps, "fragment" | "uniforms" | "colors"> {
  /** One to three spot inks as CSS colors, printed in order. */
  inks?: RisoInks;
  /** Largest offset of each ink layer from the others, in CSS pixels. */
  misregistration?: number;
  /** How much each layer breaks up into ink specks, from 0 (smooth tone) to 1. */
  grain?: number;
  /** How a layer turns tone into ink: random specks, or an angled dot screen. */
  screen?: RisoScreen;
  /** Dot screen period in CSS pixels, when `screen` is `"dots"`. */
  size?: number;
  /** Picks the misregistration and the speck pattern. */
  seed?: number;
}

const DEFAULT_INKS: RisoInks = ["#ff48b0", "#0078bf"];

const FRAGMENT = `
uniform vec4 uSpot0;
uniform vec4 uSpot1;
uniform vec4 uSpot2;
uniform float uCount;
uniform float uShift;
uniform float uGrain;
uniform float uScreen;
uniform float uSize;
uniform float uSeed;

// Everything is worked out in "filter" space, where each ink layer multiplies
// what is under it: f = paper * product(1 - coverage * effect). On light
// paper, f is the color itself and an ink's effect is the light it absorbs.
// On dark paper the inks glow instead, so f is one minus the color and an
// ink's effect is its own color. Set once per pixel in main().
bool gDark;
vec3 gPaper;
vec3 gEffect[3];

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec2 p, float k) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, k));
  float b = hash(vec3(i + vec2(1.0, 0.0), k));
  float c = hash(vec3(i + vec2(0.0, 1.0), k));
  float d = hash(vec3(i + vec2(1.0, 1.0), k));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec3 straight(vec4 c) {
  return c.a > 0.0 ? c.rgb / c.a : vec3(1.0);
}

vec3 toFilter(vec3 rgb) {
  return gDark ? 1.0 - rgb : rgb;
}

float share(vec3 missing, vec3 e) {
  float d = dot(e, e);
  return d > 1e-4 ? clamp(dot(missing, e) / d, 0.0, 1.0) : 0.0;
}

// Coverage of every ink for one source color. Each ink takes its share by
// projecting the color's missing light onto the light that ink removes. Then
// one scale for all of them is solved, so the print's brightness matches the
// photo's relative to the paper and overlapping inks never print too dark.
vec3 separate(vec3 rgb) {
  vec3 target = toFilter(rgb);
  vec3 missing = 1.0 - target;
  vec3 cover = vec3(share(missing, gEffect[0]), share(missing, gEffect[1]), share(missing, gEffect[2]));
  float peak = max(max(cover.x, cover.y), cover.z);
  if (peak <= 0.0) return vec3(0.0);
  vec3 a0 = cover.x * gEffect[0];
  vec3 a1 = cover.y * gEffect[1];
  vec3 a2 = cover.z * gEffect[2];
  float goal = luma(target) * luma(gPaper);
  // Brightness falls smoothly and convexly as the scale grows, so Newton's
  // method from the far end lands on the root without overshooting.
  float hi = 1.0 / peak;
  float s = hi;
  for (int i = 0; i < 5; i++) {
    vec3 t0 = 1.0 - s * a0;
    vec3 t1 = 1.0 - s * a1;
    vec3 t2 = 1.0 - s * a2;
    float f = luma(gPaper * t0 * t1 * t2) - goal;
    float slope = luma(gPaper * -(a0 * t1 * t2 + a1 * t0 * t2 + a2 * t0 * t1));
    s = clamp(s - f / min(slope, -1e-4), 0.0, hi);
  }
  return cover * s;
}

vec2 offsetOf(float k) {
  float a = hash(vec3(uSeed, k, 1.0)) * 6.2831853;
  float r = sqrt(hash(vec3(uSeed, k, 2.0)));
  return vec2(cos(a), sin(a)) * r * uShift * uDpr;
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
  for (int i = 0; i < 8; i++) {
    float mid = 0.5 * (lo + hi);
    if (dotArea(mid) < coverage) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

// One ink layer at this pixel, from 0 (bare) to 1 (solid ink).
float layer(vec2 frag, int k) {
  float n = float(k);
  vec2 p = frag + offsetOf(n);
  // Ink lays down unevenly, with a slow drift in density across the sheet. A
  // power curve leaves solid ink and bare paper alone and averages out.
  float density = exp2(0.6 * uGrain * (noise(p / (24.0 * uDpr), n + uSeed) - 0.5));
  if (uScreen > 0.5) {
    float angle = radians(n * 30.0 + 15.0);
    mat2 toScreen = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
    float cell = uSize * uDpr;
    vec2 q = toScreen * p / cell;
    vec2 center = transpose(toScreen) * ((floor(q) + 0.5) * cell);
    // Derivatives first: they are undefined after a return that only some
    // neighboring pixels take.
    float aa = fwidth(q.x) * 0.5;
    float coverage = pow(separate(texture(uImage, imageUv(center)).rgb)[k], density);
    // A dot of radius zero still antialiases to half coverage at its center.
    if (coverage <= 0.0) return 0.0;
    float radius = dotRadius(coverage);
    return 1.0 - smoothstep(radius - aa, radius + aa, length(fract(q) - 0.5));
  }
  float c = pow(separate(texture(uImage, imageUv(p)).rgb)[k], density);
  // Specks where the grain lets ink through. The threshold is spread evenly
  // over 0 to 1, so the layer keeps its average coverage and grain never
  // shifts the tone; folding smooth noise makes the specks clump like ink.
  vec2 g = p / (1.6 * uDpr);
  float threshold = fract(noise(g, n * 7.0 + uSeed) * 3.0 + hash(vec3(floor(p), n + uSeed)) * 0.35);
  // The fold runs slightly high in the middle; this flattens it to within 0.006.
  threshold -= 0.053 * threshold * (1.0 - threshold);
  return mix(c, step(threshold, c), uGrain);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec3 paper = straight(uPaper);
  gDark = luma(paper) < 0.5;
  gPaper = toFilter(paper);
  int count = int(uCount + 0.5);
  vec4 spots[3] = vec4[3](uSpot0, uSpot1, uSpot2);
  for (int k = 0; k < 3; k++) {
    vec3 c = straight(spots[k]);
    gEffect[k] = k < count ? (gDark ? c : 1.0 - c) * spots[k].a : vec3(0.0);
  }

  vec3 f = gPaper;
  for (int k = 0; k < 3; k++) {
    if (k >= count) break;
    f *= 1.0 - layer(frag, k) * gEffect[k];
  }
  outColor = vec4(toFilter(f), 1.0);
}
`;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function RisoPrint({
  inks = DEFAULT_INKS,
  misregistration = 2,
  grain = 0.4,
  screen = "grain",
  size = 6,
  seed = 1,
  className,
  ...props
}: RisoPrintProps) {
  return (
    <ShaderSurface
      {...props}
      fragment={FRAGMENT}
      uniforms={{
        uCount: inks.length,
        uShift: Math.max(0, misregistration),
        uGrain: clamp(grain, 0, 1),
        uScreen: SCREENS[screen],
        uSize: Math.max(2, size),
        uSeed: seed,
      }}
      colors={{ uSpot0: inks[0], uSpot1: inks[1] ?? "", uSpot2: inks[2] ?? "" }}
      className={cn("bg-background text-foreground", className)}
    />
  );
}
