"use client";

import { type MouseEvent, type PointerEvent, useState } from "react";

import { clamp, GLASS_OPTICS, type GlassPoint, pointerPosition } from "./glass-optics";
import ShaderSurface, { type ShaderSurfaceProps } from "./shader-surface";

const CENTER: GlassPoint = [0.5, 0.5];
/** How quickly the bubble catches up with the pointer, per second. */
const FOLLOW = 10;
/** How quickly the point trailing the bubble catches up, per second. Sets the stretch. */
const TRAIL = 5;
const MAX_RIPPLES = 3;
const NO_RIPPLE = [0, 0, -100] as const;

export interface GlassBubbleProps
  extends Omit<ShaderSurfaceProps, "fragment" | "uniforms" | "intro"> {
  /** Bubble width as a fraction of the element's shorter side, from 0.1 to 1. */
  size?: number;
  /** Thickness of the glass. Around 1 the picture flips near the rim. */
  thickness?: number;
  /** How far the glass splits light into colors, from 0 to 1. */
  dispersion?: number;
  /** How much the outline ripples, from 0 for a still sphere to 1. */
  wobble?: number;
  /** Where the bubble sits, from 0 to 1 across and down. */
  position?: GlassPoint;
  /** Let the bubble trail the mouse, and send a ripple through it on click or tap. */
  pointer?: boolean;
  /** How much of the element's text color tints the glass, from 0 to 1. */
  tint?: number;
}

const FRAGMENT = `${GLASS_OPTICS}
uniform vec2 uTo;
uniform vec2 uLead;
uniform vec2 uTail;
uniform float uSince;
uniform vec3 uRipple0;
uniform vec3 uRipple1;
uniform vec3 uRipple2;
uniform float uRadius;
uniform float uThickness;
uniform float uWobble;

const float FOLLOW = ${FOLLOW.toFixed(1)};
const float TRAIL = ${TRAIL.toFixed(1)};

vec2 gCenter;
float gRadius;
vec2 gHeading;
float gStretch;
float gTime;

vec2 toView(vec2 point) {
  return vec2(point.x, 1.0 - point.y) * uRes / uDpr;
}

// A ring of waves running out from a click, fading over about two seconds.
float wave(vec3 ripple, vec2 p, out float jiggle) {
  float age = gTime - ripple.z;
  jiggle = 0.0;
  if (uMotion < 0.5 || age < 0.0 || age > 2.5) return 0.0;
  float fade = exp(-age * 2.2);
  float d = length(p - toView(ripple.xy)) - age * 240.0;
  jiggle = fade * exp(-age * 1.5);
  return sin(d * 0.09) * exp(-d * d / 1800.0) * fade * 0.14;
}

// Height of the bubble from 0 at its outline to about 1 at its top, and the
// distance from its center relative to the outline.
vec2 dome(vec2 p) {
  float j0;
  float j1;
  float j2;
  float rings = wave(uRipple0, p, j0) + wave(uRipple1, p, j1) + wave(uRipple2, p, j2);
  float jiggle = j0 + j1 + j2;

  // The outline is measured in screen space, so it never turns to face the way
  // the bubble moves. Stretching only scales it along and across that line.
  vec2 d = (p - gCenter) / gRadius;
  float a = atan(d.y, d.x);
  float along = dot(d, gHeading);
  vec2 across = d - along * gHeading;
  d = gHeading * along / (1.0 + gStretch) + across * (1.0 + gStretch * 0.45);
  float t = gTime;
  float outline = 1.0 + uWobble * (
    0.07 * sin(3.0 * a + t * 1.3) +
    0.05 * sin(2.0 * a - t * 0.9 + 1.7) +
    0.03 * sin(5.0 * a + t * 2.1 + 0.6)
  ) + 0.06 * jiggle * sin(4.0 * a - t * 14.0);
  float r = length(d) / outline;
  float h = sqrt(max(1.0 - r * r, 0.0));
  return vec2(h + rings * smoothstep(0.0, 0.3, h), r);
}

void main() {
  vec2 view = uRes / uDpr;
  vec2 p = gl_FragCoord.xy / uDpr;
  gTime = uTime * uMotion;
  // The bubble eases toward uTo, and a trailing point eases toward the bubble.
  // The gap between them sets the stretch, so it turns smoothly with the pointer.
  float age = max(uTime - uSince, 0.0);
  float lead = uMotion > 0.5 ? exp(-age * FOLLOW) : 0.0;
  float tail = uMotion > 0.5 ? exp(-age * TRAIL) : 0.0;
  vec2 pull = uLead * TRAIL / (TRAIL - FOLLOW);
  gCenter = toView(uTo + uLead * lead);
  gRadius = uRadius * min(view.x, view.y);
  vec2 gap = gCenter - toView(uTo + pull * lead + (uTail - pull) * tail);
  float spread = length(gap);
  gHeading = spread > 0.01 ? gap / spread : vec2(1.0, 0.0);
  gStretch = 0.35 * (1.0 - exp(-spread / gRadius * 0.6));

  vec2 here = dome(p);
  float dx = dome(p + vec2(1.0, 0.0)).x - dome(p - vec2(1.0, 0.0)).x;
  float dy = dome(p + vec2(0.0, 1.0)).x - dome(p - vec2(0.0, 1.0)).x;
  float inside = clamp((1.0 - here.y) * gRadius * uDpr, 0.0, 1.0);
  vec3 n = normalize(vec3(-vec2(dx, dy) * 0.5 * gRadius * inside, 1.0));

  float covered = clamp((1.0 - here.y) * gRadius * uDpr + 0.5, 0.0, 1.0);
  vec3 color = mix(tap(gl_FragCoord.xy, 0.0), glassLight(refracted(n, gRadius * 1.1 * uThickness, 0.0), n), covered);
  float rim = abs(1.0 - here.y) * gRadius * uDpr;
  color *= 1.0 - (1.0 - smoothstep(0.0, 1.5, rim)) * 0.35;
  outColor = vec4(clamp(color, 0.0, 1.0), 1.0);
}
`;

interface Glide {
  key: string;
  to: GlassPoint;
  lead: GlassPoint;
  tail: GlassPoint;
  since: number;
}

const rest = (key: string, at: GlassPoint): Glide => ({
  key,
  to: at,
  lead: [0, 0],
  tail: [0, 0],
  since: -100,
});

/** Seconds on the clock the shader animates with. */
const now = () => performance.now() / 1000;

export default function GlassBubble({
  size = 0.5,
  thickness = 1,
  dispersion = 0.35,
  wobble = 1,
  position = CENTER,
  pointer = true,
  tint = 0,
  onClick,
  onPointerMove,
  ...props
}: GlassBubbleProps) {
  const key = position.join();
  const [glide, setGlide] = useState(() => rest(key, position));
  const [ripples, setRipples] = useState<ReadonlyArray<readonly [number, number, number]>>([]);
  if (glide.key !== key) setGlide(rest(key, position));
  const shown = glide.key === key ? glide : rest(key, position);

  const glideTo = (to: GlassPoint) => {
    setGlide((previous) => {
      const base = previous.key === key ? previous : rest(key, position);
      const time = now();
      const age = Math.max(0, time - base.since);
      const lead = Math.exp(-age * FOLLOW);
      const tail = Math.exp(-age * TRAIL);
      const at = (i: number) => {
        const pull = (base.lead[i] * TRAIL) / (TRAIL - FOLLOW);
        return [
          base.to[i] + base.lead[i] * lead - to[i],
          base.to[i] + pull * lead + (base.tail[i] - pull) * tail - to[i],
        ];
      };
      const [x, y] = [at(0), at(1)];
      return { key, to, lead: [x[0], y[0]], tail: [x[1], y[1]], since: time };
    });
  };

  const handleClick = (event: MouseEvent<HTMLImageElement>) => {
    onClick?.(event);
    if (!pointer) return;
    const at = pointerPosition(event);
    glideTo(at);
    setRipples((previous) => [...previous.slice(1 - MAX_RIPPLES), [at[0], at[1], now()] as const]);
  };

  const handlePointerMove = (event: PointerEvent<HTMLImageElement>) => {
    onPointerMove?.(event);
    if (pointer && event.pointerType === "mouse") glideTo(pointerPosition(event));
  };

  return (
    <ShaderSurface
      {...props}
      onClick={pointer || onClick ? handleClick : undefined}
      onPointerMove={pointer || onPointerMove ? handlePointerMove : undefined}
      fragment={FRAGMENT}
      uniforms={{
        uTo: shown.to,
        uLead: shown.lead,
        uTail: shown.tail,
        uSince: shown.since,
        uRipple0: ripples[0] ?? NO_RIPPLE,
        uRipple1: ripples[1] ?? NO_RIPPLE,
        uRipple2: ripples[2] ?? NO_RIPPLE,
        uRadius: clamp(size, 0.1, 1) / 2,
        uThickness: Math.max(0, thickness),
        uWobble: clamp(wobble, 0, 1),
        uShine: 0.6,
        uDispersion: clamp(dispersion, 0, 1),
        uTint: clamp(tint, 0, 1),
      }}
    />
  );
}
