"use client";

import { clamp, GLASS_OPTICS } from "./glass-optics";
import ShaderSurface, { type ShaderSurfaceProps } from "./shader-surface";

const PATTERNS = {
  tiles: { id: 0, angle: 45, shine: 0.06, dispersion: 0.4, frost: 1.6 },
  reeds: { id: 1, angle: 0, shine: 0.3, dispersion: 0.6, frost: 1.2 },
  slices: { id: 2, angle: -4, shine: 0.4, dispersion: 1, frost: 0.6 },
} as const satisfies Record<
  string,
  { id: number; angle: number; shine: number; dispersion: number; frost: number }
>;

export type GlassPattern = keyof typeof PATTERNS;

export interface GlassImageProps
  extends Omit<ShaderSurfaceProps, "fragment" | "uniforms" | "intro"> {
  /** Texture of the glass. */
  pattern?: GlassPattern;
  /** Cell size in CSS pixels: tile width, reed width, or slat height. */
  size?: number;
  /** Thickness of the glass. Higher bends the picture further. */
  strength?: number;
  /** How far the glass splits light into colors at steep edges, from 0 to 1. */
  dispersion?: number;
  /** Rotation in degrees for tiles and slices. Defaults to 45 for tiles and -4 for slices. */
  angle?: number;
  /** How much of the element's text color tints the glass, from 0 to 1. */
  tint?: number;
}

const FRAGMENT = `${GLASS_OPTICS}
uniform float uPattern;
uniform float uSize;
uniform float uStrength;
uniform float uAngle;
uniform float uFrost;

mat2 rotation(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Signed slope of a facet in -0.5..0.5 that eases to zero within one device
// pixel of its crease and its border, so edges never alias.
float facet(float v, float px) {
  return sign(v) * min(1.0, abs(v) / px) * clamp((0.5 - abs(v)) / px, 0.0, 1.0);
}

void main() {
  vec2 p = gl_FragCoord.xy / uDpr;
  float px = 1.0 / (uSize * uDpr);
  int pattern = int(uPattern + 0.5);
  vec3 n;
  float line = 0.0;
  float core = 0.0;

  if (pattern == 0) {
    mat2 m = rotation(uAngle);
    vec2 f = fract(m * p / uSize) - 0.5;
    float w = smoothstep(-px, px, abs(f.x) - abs(f.y));
    vec2 slope = mix(vec2(0.0, facet(f.y, px)), vec2(facet(f.x, px), 0.0), w) * m;
    n = normalize(vec3(slope * 0.32, 1.0));
  } else if (pattern == 1) {
    float f = fract(p.x / uSize) - 0.5;
    float seam = clamp((0.5 - abs(f)) / px, 0.0, 1.0);
    float s = 1.8 * f * seam;
    n = vec3(s, 0.0, sqrt(1.0 - s * s));
    core = (1.0 - seam) * 0.35;
  } else {
    mat2 m = rotation(uAngle);
    float y = (m * p).y / uSize;
    float band = floor(y);
    float f = fract(y);
    float tilt = mix(hash(vec2(band - 1.0, 3.1)), hash(vec2(band, 3.1)), min(1.0, f / px));
    n = normalize(vec3(vec2(tilt * 2.0 - 1.0, 0.0) * m * 0.45, 1.0));
    line = smoothstep(1.0 - 2.5 * px, 1.0 - 0.5 * px, f);
  }

  vec3 color = glassLight(refracted(n, uStrength * 5.0, frostLevel(uFrost)), n);
  color = (color + line * uShine) * (1.0 - core);
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

export default function GlassImage({
  pattern = "tiles",
  size = 24,
  strength = 12,
  dispersion,
  angle,
  tint = 0,
  ...props
}: GlassImageProps) {
  const look = PATTERNS[pattern];
  return (
    <ShaderSurface
      {...props}
      fragment={FRAGMENT}
      uniforms={{
        uPattern: look.id,
        uSize: Math.max(4, size),
        uStrength: Math.max(0, strength),
        uAngle: ((angle ?? look.angle) * Math.PI) / 180,
        uShine: look.shine,
        uDispersion: clamp(dispersion ?? look.dispersion, 0, 1),
        uFrost: look.frost,
        uTint: clamp(tint, 0, 1),
      }}
    />
  );
}
