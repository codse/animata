/**
 * Gold as a material: a surface with real relief that reflects a small studio, drawn with WebGL.
 * A surface draws once each time its light or turn changes, and nothing runs while it is still.
 */

type Draw = (context: OffscreenCanvasRenderingContext2D) => void;

/** One raised shape. Sizes are in pixels of the relief. */
type Layer = {
  draw: Draw;
  /** How far in from its edge the shape rises to full height. */
  bevel: number;
  height: number;
  soften?: number;
};

export type Relief = { width: number; height: number; data: Float32Array };

const FONT = "Urbanist, sans-serif";

/** The brand face, which the raised letters are cut from. A slow font is not worth waiting for. */
export const loadGoldFont = () =>
  Promise.race([
    document.fonts.load(`600 40px ${FONT}`, "Pro$0123456789").catch(() => []),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);

/**
 * Distance in pixels from each filled pixel to the shape's edge. A partly covered pixel counts as
 * a fraction of one, so curves keep the smoothness of the drawing.
 */
function distanceInside(mask: Float32Array, width: number, height: number) {
  // An empty border all around, so every pixel has neighbors.
  const stride = width + 2;
  const distance = new Float32Array(stride * (height + 2));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = mask[y * width + x];
      distance[(y + 1) * stride + x + 1] = alpha < 1 ? alpha : 1e4;
    }
  }
  // Two sweeps: down and right, then back up and left.
  const first = stride + 1;
  const last = height * stride + width;
  for (const step of [1, -1]) {
    for (let i = step > 0 ? first : last; i >= first && i <= last; i += step) {
      const now = distance[i];
      if (now <= 1) continue;
      const straight = Math.min(distance[i - step], distance[i - step * stride]) + 1;
      const diagonal =
        Math.min(distance[i - step * (stride + 1)], distance[i - step * (stride - 1)]) + Math.SQRT2;
      distance[i] = Math.min(now, straight, diagonal);
    }
  }
  const result = new Float32Array(width * height);
  for (let y = 0; y < height; y++)
    result.set(distance.subarray((y + 1) * stride + 1, (y + 1) * stride + 1 + width), y * width);
  return result;
}

/** One box blur along rows (`stride` 1) or columns (`stride` width). */
function blurLines(
  source: Float32Array,
  lines: number,
  lineStep: number,
  length: number,
  stride: number,
  radius: number,
) {
  const result = new Float32Array(source.length);
  const share = 1 / (2 * radius + 1);
  for (let line = 0; line < lines; line++) {
    const start = line * lineStep;
    const end = start + (length - 1) * stride;
    // Beyond either end, the last pixel repeats.
    let sum = source[start] * (radius + 1);
    for (let i = 1; i <= radius; i++) sum += source[Math.min(end, start + i * stride)];
    for (let i = 0; i < length; i++) {
      const at = start + i * stride;
      result[at] = sum * share;
      sum += source[Math.min(end, at + (radius + 1) * stride)];
      sum -= source[Math.max(start, at - radius * stride)];
    }
  }
  return result;
}

function blur(source: Float32Array, width: number, height: number, radius: number) {
  let result = source;
  for (let pass = 0; pass < 2; pass++) {
    result = blurLines(result, height, width, width, 1, radius);
    result = blurLines(result, width, 1, height, width, radius);
  }
  return result;
}

/** Turns shapes into slopes. The first layer is the body; the ones after it are polished. */
function relief(width: number, height: number, layers: Layer[]): Relief {
  const context = new OffscreenCanvas(width, height).getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No 2D canvas");
  const count = width * height;
  const surface = new Float32Array(count);
  const body = new Float32Array(count);
  const polish = new Float32Array(count);

  layers.forEach((layer, index) => {
    context.clearRect(0, 0, width, height);
    context.save();
    layer.draw(context);
    context.restore();
    const pixels = context.getImageData(0, 0, width, height).data;
    const mask = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      mask[i] = pixels[i * 4 + 3] / 255;
      if (index === 0) body[i] = mask[i];
      else polish[i] = Math.max(polish[i], mask[i]);
    }
    if (!layer.height) return;
    // A quarter-round edge, softened a little so it has no hard crease.
    const rise = distanceInside(mask, width, height).map((d) => {
      const t = Math.min(1, d / layer.bevel);
      return layer.height * Math.sqrt(1 - (1 - t) ** 2);
    });
    const soft = blur(rise, width, height, layer.soften ?? 1);
    for (let i = 0; i < count; i++) surface[i] += soft[i];
  });

  const data = new Float32Array(count * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      data[i * 4] = (surface[x > 0 ? i - 1 : i] - surface[x < width - 1 ? i + 1 : i]) / 2;
      data[i * 4 + 1] =
        (surface[y < height - 1 ? i + width : i] - surface[y > 0 ? i - width : i]) / 2;
      data[i * 4 + 2] = polish[i];
      data[i * 4 + 3] = body[i];
    }
  }
  return { width, height, data };
}

/** Keeps the last few reliefs, since pages that show the same ad would shape the same metal. */
const reliefs = new Map<string, Relief[]>();
function cached(key: string, make: () => Relief[]) {
  const found = reliefs.get(key) ?? make();
  reliefs.delete(key);
  reliefs.set(key, found);
  const oldest = reliefs.keys().next().value;
  if (reliefs.size > 4 && oldest) reliefs.delete(oldest);
  return found;
}

/** The Animata mark from `components/icons.tsx`, centered on x, y. */
function drawMark(
  context: OffscreenCanvasRenderingContext2D,
  x: number,
  y: number,
  height: number,
) {
  const scale = height / 92.8;
  const bar = (left: number, top: number, degrees: number, flip = 1) => {
    context.save();
    context.scale(flip, 1);
    context.rotate((degrees * Math.PI) / 180);
    context.beginPath();
    context.roundRect(left, top, 15.875, 89.958, 7.938);
    context.fill();
    context.restore();
  };
  context.translate(x - 65.2 * scale, y - 65.6 * scale);
  context.scale(scale, scale);
  context.translate(0.617, -5.527);
  bar(-77.96, 51.678, 17.213, -1);
  bar(72.392, -50.599, 51.226);
  context.fill(
    new Path2D(
      "M102.613 69.028a49.995 49.995 0 0 1-23.928 4.418c-25.89-1.601-35.3-20.516-41.124-20.877a7.937 7.937 0 0 0-8.412 7.433c-.077 1.888.457 3.884 1.635 5.388 11.252 13.619 27.898 22.724 46.921 23.9 11.198.693 20.369-.764 29.911-5.114l7.41-12.2z",
    ),
  );
}

/** Text a little heavier than the loaded weight, so its raised top has room to catch light. */
function drawText(
  context: OffscreenCanvasRenderingContext2D,
  text: string,
  size: number,
  x: number,
  y: number,
  tracking: number,
) {
  context.font = `600 ${size}px ${FONT}`;
  context.letterSpacing = `${size * tracking}px`;
  context.lineJoin = "round";
  context.lineWidth = size * 0.025;
  context.fillText(text, x, y);
  context.strokeText(text, x, y);
}

/** A rounded plate with "Pro" raised out of it. */
export const plateRelief = (width: number, height: number, scale: number) =>
  cached(`plate ${width} ${height} ${scale}`, () => [
    relief(width, height, [
      {
        draw: (context) => {
          context.beginPath();
          context.roundRect(0, 0, width, height, 14 * scale);
          context.fill();
        },
        bevel: 2.5 * scale,
        height: 2 * scale,
      },
      {
        draw: (context) => drawText(context, "Pro", 102 * scale, 10 * scale, 87 * scale, -0.01),
        bevel: 1.8 * scale,
        height: 1.7 * scale,
        soften: Math.max(1, Math.round(0.7 * scale)),
      },
    ]),
  ]);

/** Both faces of the coin: the mark, then the price. */
export const coinRelief = (size: number, price: string) =>
  cached(`coin ${size} ${price}`, () => {
    const center = size / 2;
    const unit = size / 240;
    const face = (art: Draw) =>
      relief(size, size, [
        {
          draw: (context) => {
            context.beginPath();
            context.arc(center, center, center, 0, Math.PI * 2);
            context.fill();
          },
          bevel: 1,
          height: 0,
        },
        {
          draw: (context) => {
            context.beginPath();
            context.arc(center, center, size * 0.477, 0, Math.PI * 2);
            context.lineWidth = size * 0.04;
            context.stroke();
          },
          bevel: 4 * unit,
          height: 4.4 * unit,
        },
        {
          draw: art,
          bevel: 5 * unit,
          height: 5 * unit,
          soften: Math.max(1, Math.round(1.4 * unit)),
        },
      ]);
    return [
      face((context) => drawMark(context, center, center, size * 0.56)),
      face((context) => {
        // The price fills the same width whether it has two figures or three.
        context.textAlign = "center";
        context.font = `600 100px ${FONT}`;
        const fit = Math.min(size * 0.42, (size * 0.72 * 100) / context.measureText(price).width);
        drawText(context, price, fit, size * 0.49, center + fit * 0.35, -0.03);
      }),
    ];
  });

const COMMON = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform vec2 light;
uniform float density;
uniform float turn;
uniform sampler2D front;
uniform sampler2D back;
out vec4 color;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float band(float x, float center, float width) {
  x = (x - center) / width;
  return exp(-x * x);
}

// The studio: a dim room, one tall window with a crisp edge, a thin strip light and a soft lamp.
float studio(vec3 ray) {
  ray = normalize(ray);
  ray.xy += light;
  float across = dot(ray.xy, vec2(.88, .47));
  float v = .36 + .18 * smoothstep(-.6, .7, ray.y);
  v += .52 * smoothstep(-.02, .07, across) * smoothstep(.40, .16, across);
  v += .50 * band(across, .53, .035) + .26 * band(across, -.44, .16);
  v -= .16 * band(across, -.13, .10) + .10 * band(across, .44, .05);
  return clamp(v * smoothstep(-1.15, -.35, ray.z - .45 * (1. - abs(ray.y)) + .6), 0., 1.2);
}

// Brightness to gold: umber in the shadows, champagne where it is lit, nearly white in the window.
vec3 gold(float v) {
  vec3 c = mix(vec3(.13, .075, .025), vec3(.45, .29, .105), smoothstep(0., .28, v));
  c = mix(c, vec3(.76, .565, .27), smoothstep(.22, .50, v));
  c = mix(c, vec3(.95, .82, .55), smoothstep(.46, .78, v));
  return mix(c, vec3(1., .98, .92), smoothstep(.76, 1.08, v));
}

// A satin surface spreads its reflection in one direction.
float satin(vec3 ray, vec3 normal, vec2 direction, float spread) {
  float v = 0.;
  float total = 0.;
  for (int i = -7; i <= 7; i++) {
    float weight = 1. - abs(float(i)) / 8.;
    v += weight * studio(reflect(ray, normalize(normal + vec3(direction * float(i) * spread, 0.))));
    total += weight;
  }
  return v / total;
}
`;

const PLATE = `${COMMON}
void main() {
  vec2 uv = gl_FragCoord.xy / resolution;
  vec4 slope = texture(front, vec2(uv.x, 1. - uv.y));
  vec2 p = (uv - .5) * 2. * vec2(1., resolution.y / resolution.x);
  vec3 ray = normalize(vec3(p * .62, -1.));
  vec2 px = gl_FragCoord.xy / density;
  // Hairlines: long, very fine, and barely deeper than the light on them.
  float brush = noise(vec2(px.x * .012, px.y * 2.)) * .55 + noise(vec2(px.x * .03 + 7., px.y * 5.)) * .45 - .5;
  vec3 brushed = normalize(vec3(slope.xy + vec2(0., brush * .05), 1.));
  float body = satin(ray, brushed, vec2(.35, 1.), .022) + brush * .045;
  // The letters are polished: a clean mirror, turned a little so it catches another part of the room.
  float letters = 0.;
  for (int y = 0; y < 2; y++)
    for (int x = 0; x < 2; x++) {
      vec2 shift = (vec2(x, y) - .5) * .5;
      vec2 near = texture(front, vec2(uv.x, 1. - uv.y) + shift / resolution).xy;
      letters += studio(reflect(ray, normalize(vec3(near + vec2(.13, -.12), 1.)))) / 4.;
    }
  // The body never goes dark, so the ink printed on it stays readable.
  color = vec4(gold(mix(clamp(body, .46, .90), letters, slope.z)), 1.) * slope.a;
}`;

const COIN = `${COMMON}
const float THICK = .105;

vec4 trace(vec2 p) {
  vec3 ray = normalize(vec3(p, -6.));
  float c = cos(turn), s = sin(turn), tilt = .10;
  mat3 toWorld = mat3(1, 0, 0, 0, cos(tilt), sin(tilt), 0, -sin(tilt), cos(tilt)) * mat3(c, 0, -s, 0, 1, 0, s, 0, c);
  vec3 from = transpose(toWorld) * vec3(0, 0, 6.), to = transpose(toWorld) * ray;
  float side = to.z < 0. ? 1. : -1.;
  vec3 at = from + to * (side * THICK - from.z) / to.z;
  vec3 normal;
  float polish;
  if (dot(at.xy, at.xy) < 1.) {
    vec2 uv = at.xy * .5 + .5;
    uv.y = 1. - uv.y;
    vec4 slope = texture(front, uv);
    if (side < 0.) {
      slope = texture(back, vec2(1. - uv.x, uv.y));
      slope.x = -slope.x;
    }
    // Each face is very slightly domed, so the reflection rolls across it.
    normal = normalize(vec3(slope.xy + at.xy * .13, 1.)) * vec3(1., 1., side);
    polish = slope.z;
  } else {
    float a = dot(to.xy, to.xy), b = dot(from.xy, to.xy), d = b * b - a * (dot(from.xy, from.xy) - 1.);
    if (d < 0.) return vec4(0);
    at = from + to * (-b - sqrt(d)) / a;
    if (abs(at.z) > THICK) return vec4(0);
    // The milled rim.
    float lip = smoothstep(.7, 1., abs(at.z) / THICK);
    float groove = sin(atan(at.y, at.x) * 120.) * .55 * (1. - lip);
    normal = normalize(vec3(at.xy + vec2(-at.y, at.x) * groove, at.z / THICK * lip * .8));
    polish = 1.;
  }
  normal = toWorld * normal;
  float grain = noise(at.xy * 90.) * .5 + noise(at.xy * 190.) * .5 - .5;
  float v = polish > .5
    ? studio(reflect(ray, normal))
    : satin(ray, normalize(normal + vec3(vec2(grain * .02), 0.)), vec2(.7), .012) + grain * .02;
  return vec4(gold(v), 1.);
}

void main() {
  float size = min(resolution.x, resolution.y);
  vec4 sum = vec4(0);
  for (int y = 0; y < 2; y++)
    for (int x = 0; x < 2; x++)
      sum += trace(((gl_FragCoord.xy + vec2(x, y) * .5 - .25) * 2. - resolution) / size * 1.06);
  color = sum / 4.;
}`;

const VERTEX = `#version 300 es
void main() {
  gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1);
}`;

export type GoldSurface = {
  resize: (width: number, height: number, density: number, faces: Relief[]) => void;
  /** Where the light stands, from -1 to 1 each way. */
  setLight: (x: number, y: number) => void;
  /** The coin's turn around its upright axis, in radians. */
  setTurn: (radians: number) => void;
  dispose: () => void;
};

/** Sets up a canvas as gold. Returns undefined where WebGL 2 is missing. */
export function createGold(
  canvas: HTMLCanvasElement,
  kind: "plate" | "coin",
): GoldSurface | undefined {
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) return undefined;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, kind === "plate" ? PLATE : COIN],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return undefined;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return undefined;
  // biome-ignore lint/correctness/useHookAtTopLevel: a WebGL call, not a React hook.
  gl.useProgram(program);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const resolution = uniform("resolution");
  const light = uniform("light");
  const density = uniform("density");
  const turn = uniform("turn");
  gl.uniform1i(uniform("front"), 0);
  gl.uniform1i(uniform("back"), 1);
  // Smaller copies of the relief keep the coin's edge-on faces from shimmering.
  const smooth = kind === "coin" && !!gl.getExtension("EXT_color_buffer_float");
  const textures = [gl.createTexture(), gl.createTexture()];

  let frame = 0;
  let sized = false;
  const draw = () => {
    if (!sized || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    });
  };

  return {
    resize(width, height, scale, faces) {
      canvas.width = width;
      canvas.height = height;
      faces.forEach((face, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA16F,
          face.width,
          face.height,
          0,
          gl.RGBA,
          gl.FLOAT,
          face.data,
        );
        if (smooth) gl.generateMipmap(gl.TEXTURE_2D);
        const filter = smooth ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
      gl.uniform2f(resolution, width, height);
      gl.uniform1f(density, scale);
      sized = true;
      draw();
    },
    setLight(x, y) {
      gl.uniform2f(light, x, y);
      draw();
    },
    setTurn(radians) {
      gl.uniform1f(turn, radians);
      draw();
    },
    dispose() {
      cancelAnimationFrame(frame);
      for (const texture of textures) gl.deleteTexture(texture);
      gl.deleteProgram(program);
      // A canvas that has left the page gives its context back at once. One still on the page may
      // be set up again, and a lost context can't be.
      if (!canvas.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
