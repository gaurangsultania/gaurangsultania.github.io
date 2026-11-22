// One full-screen pass paints the whole room:
//   painting (+ depth parallax) → live sky through the window → moving cut-outs
//   → light glows → hover rim → dust in the light → vignette + grain.
// Painting coordinates: uv (0,0) = top-left of the image, y down.

export const MAX_GLOWS = 24
export const MAX_LAYERS = 6

export const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const layerUniforms = Array.from({ length: MAX_LAYERS }, (_, i) => `uniform sampler2D uLayer${i};`).join('\n')
const layerComposite = Array.from(
  { length: MAX_LAYERS },
  (_, i) => `
  if (${i} < uLayerCount) {
    vec4 L = layerSample(uLayer${i}, uLayerA[${i}], uLayerB[${i}], uvP);
    col = mix(col, L.rgb, L.a);
  }`
).join('')

export const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform sampler2D uBase;
uniform sampler2D uDepth;
uniform sampler2D uMask;   // r = window glass
uniform sampler2D uHover;  // r = hovered object, g = its blurred halo
${layerUniforms}
uniform vec4 uLayerA[${MAX_LAYERS}]; // kind, amp, speed, phase
uniform vec4 uLayerB[${MAX_LAYERS}]; // pivot.x, pivot.y, reach, -
uniform int uLayerCount;

uniform vec4 uGlowA[${MAX_GLOWS}];   // x, y, radius, intensity
uniform vec4 uGlowB[${MAX_GLOWS}];   // r, g, b, mode (0 steady, 1 flicker, 2 twinkle)
uniform int uGlowCount;

uniform vec2 uCenter;
uniform vec2 uExt;
uniform vec2 uPointer;
uniform vec2 uRes;
uniform float uAspect;     // image width / height
uniform float uFocus;
uniform float uStrength;
uniform float uTime;
uniform float uHoverAmt;
uniform float uHorizon;    // where the city meets the sky (uv.y)
uniform float uSkyTop;     // top of the window opening (uv.y)

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), u.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
  return v;
}

vec2 parallax(vec2 uv, float depth) {
  return uv + uPointer * (depth - uFocus) * uStrength * vec2(1.0, uAspect);
}

vec4 layerSample(sampler2D t, vec4 a, vec4 b, vec2 uv) {
  float kind = a.x, amp = a.y, s = sin(uTime * a.z + a.w);
  vec2 piv = b.xy;
  vec2 q = uv;
  if (kind < 0.5) {
    // sway: anchored at the pivot line, tips move most
    float w = clamp(abs(uv.y - piv.y) / b.z, 0.0, 1.0);
    q.x -= amp * s * w * w;
    q.x -= amp * 0.35 * sin(uTime * a.z * 2.3 + a.w + uv.y * 30.0) * w;
  } else if (kind < 1.5) {
    // bob: a small rotation about the pivot (a head nodding along)
    vec2 d = (uv - piv) * vec2(uAspect, 1.0);
    float an = amp * s;
    d = mat2(cos(an), -sin(an), sin(an), cos(an)) * d;
    q = piv + d / vec2(uAspect, 1.0);
    q.y += amp * 0.02 * (0.5 + 0.5 * s);
  } else {
    // breathe: a gentle vertical swell from the pivot
    float k = 1.0 + amp * (0.5 + 0.5 * s);
    q.y = piv.y + (uv.y - piv.y) / k;
    q.x = piv.x + (uv.x - piv.x) / (1.0 + amp * 0.4 * (0.5 + 0.5 * s));
  }
  return texture2D(t, q);
}

// the city at dusk, drawn live behind the glass
vec3 outside(vec2 uv) {
  // the far world parallaxes as if at depth 0
  vec2 o = parallax(uv, 0.0) - uv;
  vec2 p = uv + o * 1.6;
  float t = clamp((p.y - uSkyTop) / max(uHorizon - uSkyTop, 0.01), 0.0, 1.2);
  vec3 col = mix(vec3(0.09, 0.10, 0.28), vec3(0.42, 0.27, 0.58), smoothstep(0.0, 0.65, t));
  col = mix(col, vec3(1.0, 0.62, 0.50), smoothstep(0.6, 1.05, t));

  // stars high up
  vec2 sg = floor(p * vec2(420.0, 236.0));
  float st = step(0.996, hash2(sg)) * (1.0 - smoothstep(0.0, 0.5, t));
  col += st * (0.6 + 0.4 * sin(uTime * 2.0 + hash2(sg) * 40.0)) * vec3(1.0, 0.95, 0.85);

  // drifting cloud bands
  float c = fbm(vec2(p.x * 5.0 + uTime * 0.012, p.y * 16.0));
  float band = smoothstep(0.52, 0.78, c) * smoothstep(0.05, 0.4, t) * (1.0 - smoothstep(0.85, 1.0, t));
  col = mix(col, mix(vec3(0.85, 0.55, 0.70), vec3(1.0, 0.75, 0.62), t), band * 0.55);

  // a rare shooting star (the galaxy you came from)
  float cyc = mod(uTime, 13.0);
  if (cyc < 0.9) {
    float k = cyc / 0.9;
    vec2 a0 = vec2(0.40 + hash(floor(uTime / 13.0)) * 0.2, uSkyTop + 0.02);
    vec2 head = a0 + vec2(0.12, 0.05) * k;
    vec2 d = (p - head) * vec2(uAspect, 1.0);
    vec2 dir = normalize(vec2(0.12 * uAspect, 0.05));
    float along = dot(d, -dir);
    float across = abs(d.x * dir.y - d.y * dir.x);
    float tail = step(0.0, along) * (1.0 - smoothstep(0.0, 0.05, along)) * (1.0 - smoothstep(0.0, 0.0012, across));
    col += tail * (1.0 - k) * 1.4;
  }

  // two rows of buildings: far (hazy) and near (dark, windows lit)
  for (int layer = 0; layer < 2; layer++) {
    float fl = float(layer);
    vec2 q = uv + o * (1.0 + 0.5 * fl);
    float cols = 46.0 + 30.0 * fl;
    float bx = floor(q.x * cols + fl * 13.0);
    float h = uHorizon - (0.035 + 0.11 * hash(bx * 1.7 + fl) * (0.6 + 0.4 * fl)) * (0.7 + 0.5 * fl) * 0.7;
    if (q.y > h) {
      vec3 bcol = layer == 0 ? vec3(0.30, 0.22, 0.42) : vec3(0.12, 0.10, 0.22);
      col = bcol;
      if (layer == 1) {
        vec2 wg = vec2(fract(q.x * cols * 4.0), fract(q.y * 260.0));
        vec2 wid = vec2(floor(q.x * cols * 4.0), floor(q.y * 260.0));
        float win = step(0.25, wg.x) * step(wg.x, 0.75) * step(0.3, wg.y) * step(wg.y, 0.8);
        float on = step(0.62, hash2(wid + bx));
        // now and then a light switches
        on *= step(0.08, fract(hash2(wid * 1.3) + uTime * 0.02 * hash2(wid)));
        col += win * on * vec3(1.0, 0.78, 0.45) * 0.85;
      }
    }
  }
  // a plane's blinking light crossing slowly
  vec2 pl = vec2(fract(uTime * 0.008), uSkyTop + (uHorizon - uSkyTop) * 0.35);
  float pd = length((p - pl) * vec2(uAspect, 1.0) * uRes.y);
  col += (1.0 - smoothstep(0.0, 2.5, pd)) * step(0.5, fract(uTime * 0.9)) * vec3(1.0, 0.4, 0.4);
  return col;
}

void main() {
  vec2 screen = vec2(vUv.x, 1.0 - vUv.y);
  vec2 uv = uCenter + (screen - 0.5) * uExt;

  // depth parallax, refined a couple of times so edges stay put
  vec2 uvP = uv;
  for (int i = 0; i < 3; i++) uvP = parallax(uv, texture2D(uDepth, uvP).r);

  vec3 col = texture2D(uBase, uvP).rgb;

  float glass = texture2D(uMask, uvP).r;
  if (glass > 0.01) col = mix(col, outside(uvP), glass);

  ${layerComposite}

  // lights: lamps, screens, string lights
  vec2 ph = uvP * vec2(uAspect, 1.0);
  float lit = 0.0;
  for (int i = 0; i < ${MAX_GLOWS}; i++) {
    if (i >= uGlowCount) break;
    vec4 g = uGlowA[i];
    vec4 gb = uGlowB[i];
    float d = length(ph - g.xy * vec2(uAspect, 1.0)) / g.z;
    float f = exp(-d * d * 2.2);
    float k = 1.0;
    if (gb.w > 0.5 && gb.w < 1.5) k = 0.9 + 0.06 * sin(uTime * 7.3 + float(i)) + 0.04 * sin(uTime * 13.1 + float(i) * 3.0);
    else if (gb.w > 1.5) k = 0.55 + 0.45 * sin(uTime * 1.6 + float(i) * 1.9);
    col += gb.rgb * g.w * f * k;
    lit += g.w * f;
  }

  // hovered object: lift it a touch and give it a soft rim of light
  vec4 hm = texture2D(uHover, uvP);
  col *= 1.0 + 0.18 * hm.r * uHoverAmt;
  col += vec3(1.0, 0.88, 0.7) * max(hm.g - hm.r, 0.0) * 0.45 * uHoverAmt;

  // dust drifting through the light
  for (int i = 0; i < 36; i++) {
    float fi = float(i);
    vec2 base = vec2(hash(fi * 3.1), hash(fi * 7.7));
    vec2 mp = fract(base + vec2(0.006 * sin(uTime * 0.3 + fi), -uTime * (0.002 + 0.003 * hash(fi))));
    float md = length((uvP - mp) * vec2(uAspect, 1.0) * uRes.y);
    col += (1.0 - smoothstep(0.6, 1.8, md)) * clamp(lit * 1.4, 0.0, 1.0) * vec3(1.0, 0.92, 0.75) * 0.7;
  }

  // lo-fi finish: vignette and grain
  float v = length((vUv - 0.5) * vec2(1.0, 0.85));
  col *= 1.0 - smoothstep(0.35, 0.95, v) * 0.55;
  col += (hash2(vUv * uRes + fract(uTime * 7.0) * 100.0) - 0.5) * 0.045;

  gl_FragColor = vec4(col, 1.0);
}
`
