import { type MouseEvent, useState } from "react";

export type GlassPoint = readonly [x: number, y: number];

/**
 * GLSL shared by the glass effects. It declares `uDispersion`, `uShine`, and
 * `uTint`, and adds `refracted()`, which reads the picture through a surface
 * normal, and `glassLight()`, which adds tint, edge reflection, and highlight.
 */
export const GLASS_OPTICS = `
uniform float uDispersion;
uniform float uShine;
uniform float uTint;

const float IOR = 1.5;
const vec3 LIGHT = vec3(-0.447, 0.537, 0.716);
const vec3 HALFWAY = vec3(-0.241, 0.29, 0.926);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec2 hash2(vec2 p) {
  return vec2(hash(p), hash(p + 19.19));
}

// Screen offset per unit of thickness for light passing straight down through
// a surface with normal n.
vec2 bend(vec3 n, float ior) {
  vec3 r = refract(vec3(0.0, 0.0, -1.0), n, 1.0 / ior);
  return r.xy / max(-r.z, 0.2);
}

// Mip level that softens the picture by about css CSS pixels.
float frostLevel(float css) {
  vec2 cover = uRes / uImageRes;
  float texels = 1.0 / max(cover.x, cover.y);
  return log2(max(texels * max(css * uDpr, 1.0), 1.0));
}

// Blurred mip levels average whole blocks of texels, so keep their footprint
// inside the visible crop.
vec3 tap(vec2 frag, float lod) {
  vec2 lo = imageUv(vec2(0.0));
  vec2 hi = imageUv(uRes);
  vec2 inset = min(exp2(ceil(lod) + 1.0) / uImageRes, (hi - lo) * 0.5);
  lo += inset;
  hi = max(hi - inset, lo);
  return textureLod(uImage, clamp(imageUv(frag), lo, hi), lod).rgb;
}

// The picture seen through glass of the given thickness in CSS pixels, with
// red, green, and blue bent by slightly different indices.
vec3 refracted(vec3 n, float thick, float lod) {
  vec2 frag = gl_FragCoord.xy;
  float spread = 0.05 * uDispersion;
  float scale = thick * uDpr;
  return vec3(
    tap(frag + bend(n, IOR - spread) * scale, lod).r,
    tap(frag + bend(n, IOR) * scale, lod).g,
    tap(frag + bend(n, IOR + spread) * scale, lod).b
  );
}

vec3 glassLight(vec3 color, vec3 n) {
  vec3 ink = uInk.a > 0.0 ? uInk.rgb / uInk.a : vec3(1.0);
  float peak = max(max(ink.r, ink.g), ink.b);
  vec3 hue = mix(vec3(1.0), ink / max(peak, 1e-4), smoothstep(0.02, 0.15, peak));
  color = mix(color, hue * luma(color) / max(luma(hue), 0.05), uTint);
  float fresnel = 0.96 * pow(1.0 - n.z, 5.0);
  color = mix(color, vec3(0.85 + 0.15 * n.y), fresnel);
  float shade = (dot(n, LIGHT) - LIGHT.z) * 0.25;
  float spec = pow(max(dot(n, HALFWAY), 0.0), 80.0) * uShine;
  return color * (1.0 + shade) + spec;
}
`;

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Where a pointer event landed, from 0 to 1 across and down its target. */
export function pointerPosition(event: MouseEvent<Element>): GlassPoint {
  const rect = event.currentTarget.getBoundingClientRect();
  return [
    clamp((event.clientX - rect.left) / rect.width, 0, 1),
    clamp((event.clientY - rect.top) / rect.height, 0, 1),
  ];
}

/**
 * A point from 0 to 1 across and down the element, which pointer events can
 * move. It resets when `initial` changes.
 */
export function usePointerPoint(initial: GlassPoint) {
  const key = initial.join();
  const [placed, setPlaced] = useState<{ from: string; at: GlassPoint } | null>(null);
  const [x, y] = placed?.from === key ? placed.at : initial;
  const place = (event: MouseEvent<Element>) =>
    setPlaced({ from: key, at: pointerPosition(event) });
  return [[clamp(x, 0, 1), clamp(y, 0, 1)] as const, place] as const;
}
