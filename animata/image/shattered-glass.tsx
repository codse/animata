"use client";

import type { MouseEvent } from "react";

import { cn } from "@/lib/utils";

import { clamp, GLASS_OPTICS, type GlassPoint, usePointerPoint } from "./glass-optics";
import ShaderSurface, { type ShaderSurfaceProps } from "./shader-surface";

const DEFAULT_IMPACT: GlassPoint = [0.55, 0.4];
const CRACK_SECONDS = 0.6;

export interface ShatteredGlassProps
  extends Omit<ShaderSurfaceProps, "fragment" | "uniforms" | "intro"> {
  /** Shard scale in CSS pixels. Smaller gives more, finer shards. */
  size?: number;
  /** Thickness of the glass. Higher bends each shard's view further. */
  strength?: number;
  /** How far the glass splits light into colors, from 0 to 1. */
  dispersion?: number;
  /** Where the glass broke, from 0 to 1 across and down. */
  impact?: GlassPoint;
  /** Let a click move the impact point. */
  pointer?: boolean;
  /** How much of the element's text color tints the glass, from 0 to 1. */
  tint?: number;
}

const FRAGMENT = `${GLASS_OPTICS}
uniform float uSize;
uniform float uStrength;
uniform vec2 uImpact;

const float TAU = 6.28318531;

// Distance to the nearest cell border and the cell id, with cells repeating
// every period along x.
vec3 shards(vec2 x, float period) {
  vec2 ip = floor(x);
  vec2 fp = fract(x);
  vec2 nearest = vec2(0.0);
  vec2 cell = vec2(0.0);
  float best = 8.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 id = vec2(mod(ip.x + g.x, period), ip.y + g.y);
      vec2 r = g + hash2(id) * 0.85 + 0.075 - fp;
      float d = dot(r, r);
      if (d < best) {
        best = d;
        nearest = r;
        cell = g;
      }
    }
  }
  float edge = 8.0;
  for (int j = -2; j <= 2; j++) {
    for (int i = -2; i <= 2; i++) {
      vec2 g = cell + vec2(float(i), float(j));
      vec2 id = vec2(mod(ip.x + g.x, period), ip.y + g.y);
      vec2 r = g + hash2(id) * 0.85 + 0.075 - fp;
      vec2 gap = r - nearest;
      if (dot(gap, gap) > 0.00001) edge = min(edge, dot(0.5 * (nearest + r), normalize(gap)));
    }
  }
  return vec3(edge, mod(ip.x + cell.x, period), ip.y + cell.y);
}

void main() {
  vec2 view = uRes / uDpr;
  vec2 p = gl_FragCoord.xy / uDpr;
  vec2 point = vec2(uImpact.x, 1.0 - uImpact.y) * view;
  vec2 d = p - point;
  float r = length(d);
  float spokes = max(6.0, floor(TAU * 64.0 / uSize + 0.5));
  float rings = spokes / TAU * 0.25;
  float core0 = uSize * 0.6;
  vec2 polar = vec2(atan(d.y, d.x) / TAU * spokes, log(max(r, core0) / core0) * rings);
  vec3 s = shards(polar, spokes);
  float crack = s.x / max(fwidth(s.x), 1e-4);
  float reach = length(max(point, view - point)) + 40.0;
  float grow = 1.0 - pow(1.0 - uIntro, 3.0);
  float broken = 1.0 - smoothstep(reach * grow - 40.0, reach * grow, r);

  vec3 n = normalize(vec3((hash2(s.yz + 5.0) * 2.0 - 1.0) * 0.4 * broken, 1.0));
  float gain = 1.0 + (hash(s.yz + 9.0) - 0.5) * 0.14 * broken;
  float line = (1.0 - smoothstep(0.6, 1.8, crack)) * broken;
  float core = (1.0 - smoothstep(0.0, 0.9, crack)) * 0.9 * broken;

  vec3 color = glassLight(refracted(n, uStrength * 5.0, 0.0) * gain, n);
  color = (color + line * uShine) * (1.0 - core);
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export default function ShatteredGlass({
  size = 24,
  strength = 12,
  dispersion = 0.4,
  impact = DEFAULT_IMPACT,
  pointer = false,
  tint = 0,
  className,
  onClick,
  ...props
}: ShatteredGlassProps) {
  const [point, place] = usePointerPoint(impact);

  const handleClick = (event: MouseEvent<HTMLImageElement>) => {
    onClick?.(event);
    if (pointer) place(event);
  };

  return (
    <ShaderSurface
      {...props}
      onClick={pointer || onClick ? handleClick : undefined}
      fragment={FRAGMENT}
      intro={CRACK_SECONDS}
      uniforms={{
        uSize: Math.max(4, size),
        uStrength: Math.max(0, strength),
        uImpact: point,
        uShine: 0.5,
        uDispersion: clamp(dispersion, 0, 1),
        uTint: clamp(tint, 0, 1),
      }}
      className={cn(pointer && "cursor-crosshair", className)}
    />
  );
}
