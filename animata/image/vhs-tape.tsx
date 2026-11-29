"use client";

import { cn } from "@/lib/utils";

import ShaderSurface, { type ShaderMedia, type ShaderSurfaceProps } from "./shader-surface";

export interface VhsTapeProps extends Omit<ShaderSurfaceProps, "fragment" | "uniforms" | "media"> {
  /** Master control for tape age: line jitter, dropouts, grain, and tracking strength. */
  wear?: number;
  /** How far color smears to the right of the picture, in CSS pixels. */
  bleed?: number;
  /** Strength of the noisy tracking band that drifts up the frame. */
  tracking?: number;
  /** Still image or looping video. */
  media?: ShaderMedia;
}

const FRAGMENT = `
uniform float uWear;
uniform float uBleed;
uniform float uTracking;

const mat3 kToYiq = mat3(
  0.299, 0.596, 0.211,
  0.587, -0.274, -0.523,
  0.114, -0.322, 0.312
);
const mat3 kToRgb = mat3(
  1.0, 1.0, 1.0,
  0.956, -0.272, -1.106,
  0.621, -0.647, 1.703
);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

vec3 yiq(vec2 frag) {
  return kToYiq * texture(uImage, imageUv(frag)).rgb;
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  float px = uDpr;
  float t = uTime * uMotion;
  float frame = mod(floor(t * 30.0), 4096.0);
  float lineH = 2.0 * px;
  float row = floor(frag.y / lineH);
  float y = frag.y / uRes.y;

  float jitter = (hash(vec2(row, frame)) - 0.5) * 3.0 * px * uWear;
  jitter += sin(row * 0.09 + t * 1.7) * 0.8 * px * uWear;

  float center = fract(0.35 + t * 0.06);
  float dist = abs(y - center);
  dist = min(dist, 1.0 - dist);
  float height = 0.04 + 0.06 * uTracking;
  float band = (1.0 - smoothstep(0.0, height, dist)) * uTracking;
  float tear = hash(vec2(row, frame + 17.0));
  jitter += band * (tear - 0.35) * 40.0 * px * (0.4 + uWear);

  float head = 1.0 - step(0.02, y);
  jitter += head * (0.5 + hash(vec2(row, frame + 41.0))) * 24.0 * px * (0.3 + uWear);

  vec2 at = vec2(frag.x - jitter, frag.y);

  float luma = 0.25 * yiq(at - vec2(px, 0.0)).x + 0.5 * yiq(at).x + 0.25 * yiq(at + vec2(px, 0.0)).x;
  float wide = 0.5 * (yiq(at - vec2(3.0 * px, 0.0)).x + yiq(at + vec2(3.0 * px, 0.0)).x);
  luma += (luma - wide) * 0.35;

  float bleed = uBleed * px;
  vec2 chroma = vec2(0.0);
  for (int k = 0; k < 10; k++) {
    float offset = bleed * (0.5 + float(k) / 10.0);
    chroma += yiq(at - vec2(offset, 0.0)).yz;
  }
  chroma *= 0.1 * 0.9;

  float noise = hash(vec2(floor(frag.x / px), row) + frame * 7.13) - 0.5;
  luma += noise * (0.04 + 0.06 * uWear);
  chroma += (vec2(hash(vec2(row, frame + 5.0)), hash(vec2(row, frame + 9.0))) - 0.5) * 0.03 * uWear;
  luma += (hash(frag + frame) - 0.5) * band * 0.5;
  luma += (hash(frag.yx + frame) - 0.5) * head * 0.4;

  float drop = hash(vec2(row, frame + 3.0));
  if (drop > 1.0 - 0.006 * uWear) {
    float start = hash(vec2(row, frame + 11.0)) * uRes.x;
    float span = (0.05 + 0.3 * hash(vec2(row, frame + 13.0))) * uRes.x;
    float along = (frag.x - start) / span;
    float streak = step(0.0, along) * step(along, 1.0) * (1.0 - along);
    luma = mix(luma, 1.0, streak * 0.85);
    chroma *= 1.0 - streak;
  }

  vec3 rgb = kToRgb * vec3(luma, chroma);
  outColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}
`;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function VhsTape({
  wear = 0.5,
  bleed = 6,
  tracking = 0.4,
  media = "image",
  className,
  ...props
}: VhsTapeProps) {
  return (
    <ShaderSurface
      {...props}
      media={media}
      fragment={FRAGMENT}
      uniforms={{
        uWear: clamp(wear, 0, 1),
        uBleed: clamp(bleed, 0, 32),
        uTracking: clamp(tracking, 0, 1),
      }}
      className={cn("bg-black text-white", className)}
    />
  );
}
