"use client";

import { cn } from "@/lib/utils";

import ShaderSurface, { type ShaderSurfaceProps } from "./shader-surface";

const MATRICES = { 2: 1, 4: 2, 8: 3 } as const;

export type DitherMatrix = keyof typeof MATRICES;

export interface DitherImageProps extends Omit<ShaderSurfaceProps, "fragment" | "uniforms"> {
  /** Bayer matrix size. Larger matrices give more grey levels and a finer pattern. */
  matrix?: DitherMatrix;
  /** Dither pixel size in CSS pixels. */
  size?: number;
  /** Tone contrast around mid-grey. 1 keeps the photo's tones. */
  contrast?: number;
}

const FRAGMENT = `
uniform float uSize;
uniform float uLevels;
uniform float uContrast;

float bayer(ivec2 p, int levels) {
  int v = 0;
  for (int i = 0; i < 3; i++) {
    if (i >= levels) break;
    int x = (p.x >> i) & 1;
    int y = (p.y >> i) & 1;
    v += (2 * (x ^ y) + y) << (2 * (levels - 1 - i));
  }
  return (float(v) + 0.5) / float(1 << (2 * levels));
}

// Intro: the picture develops from the top down as uIntro runs from 0 to 1.
float develop(vec2 frag) {
  float y = 1.0 - frag.y / uRes.y;
  return smoothstep(y, y + 0.35, uIntro * 1.35);
}

void main() {
  float cell = max(1.0, floor(uSize * uDpr + 0.5));
  vec2 c = floor(gl_FragCoord.xy / cell);
  float ink = inkAmount(texture(uImage, imageUv((c + 0.5) * cell)).rgb, uContrast);
  ink *= develop((c + 0.5) * cell);
  outColor = mix(uPaper, uInk, step(bayer(ivec2(c), int(uLevels + 0.5)), ink));
}
`;

export default function DitherImage({
  matrix = 4,
  size = 3,
  contrast = 1,
  intro = 1.2,
  className,
  ...props
}: DitherImageProps) {
  return (
    <ShaderSurface
      {...props}
      intro={intro}
      fragment={FRAGMENT}
      uniforms={{
        uSize: Math.max(1, size),
        uLevels: MATRICES[matrix],
        uContrast: contrast,
      }}
      className={cn("bg-background text-foreground", className)}
    />
  );
}
