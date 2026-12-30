// One full-screen pass paints the whole room:
//   the picture for this time of day (two while the light changes, + depth
//   parallax) → haze and lights in the city → curtains → lamps and screens →
//   hover rim → dust in the light → vignette + grain.
// Picture coordinates: uv (0,0) = top-left, y down.

export const MAX_GLOWS = 16
export const MAX_SWAYS = 4

export const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

export const fragment = /* glsl */ `
precision highp float;
varying vec2 vUv;

uniform sampler2D uFrom;   // the picture being left
uniform sampler2D uTo;     // the picture being reached
uniform float uBlend;      // 0 = uFrom, 1 = uTo
uniform sampler2D uSharp;  // a sharper picture of one of the two, for zooming in
uniform vec2 uSharpPart;   // the part of the height it shows
uniform vec2 uSharpAmt;    // how much of it shows in uFrom and in uTo
uniform sampler2D uDepth;
uniform sampler2D uGlass;  // r = window glass
uniform vec4 uGlassBox;    // the window: x0, y0, x1, y1
uniform vec4 uHaze;        // rgb and strength of the haze over the city
uniform float uLights;     // how far the city's lights have come on
uniform float uNight;
uniform sampler2D uHover;  // r = hovered object, g = its blurred halo
uniform sampler2D uSway;   // r = soft mask of regions that sway (the curtains)
uniform vec4 uSwayA[${MAX_SWAYS}];   // box x0, y0, x1, y1
uniform vec4 uSwayB[${MAX_SWAYS}];   // pivot x, pivot y, reach, amp
uniform vec4 uSwayC[${MAX_SWAYS}];   // speed, phase, how near it is, -
uniform int uSwayCount;

uniform vec4 uGlowA[${MAX_GLOWS}];   // x, y, radius, how much it moves
uniform vec4 uGlowB[${MAX_GLOWS}];   // r, g, b, mode (0 steady, 1 screen, 2 twinkle)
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

float hash(float n) { return fract(sin(n) * 43758.5453123); }
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
// film grain: without sin(), which is coarse enough on some phones to weave a pattern
float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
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

// The city behind the glass: haze drifts between the towers, windows go on and
// off, rooftop lights pulse, and at night something flies past.
vec3 city(vec3 col, vec2 uv) {
  float lum = dot(col, vec3(0.299, 0.587, 0.114));

  // smooth noise, not a grid, so no window ever shows a square edge
  float n = noise(uv * vec2(uAspect, 1.0) * 150.0 + vec2(uTime * 0.05, uTime * 0.22));
  float lamp = smoothstep(0.42, 0.62, lum) * uLights;
  col *= 1.0 + lamp * (n - 0.5) * 0.5;

  // the red lights on the rooftops come and go slowly
  float red = smoothstep(0.2, 0.36, col.r - max(col.g, col.b)) * uNight;
  col *= 1.0 - red * 0.3 * (0.5 + 0.5 * sin(uTime * 1.3));

  float c = fbm(vec2(uv.x * uAspect * 5.0 + uTime * 0.016, uv.y * 8.0 - uTime * 0.004));
  col = mix(col, uHaze.rgb, smoothstep(0.35, 0.8, c) * uHaze.a);

  vec2 size = uGlassBox.zw - uGlassBox.xy;
  float k = fract(uTime * 0.021);
  vec2 at = uGlassBox.xy + size * vec2(1.05 - 1.1 * k, 0.3 - 0.12 * k);
  float d = length((uv - at) * vec2(uAspect, 1.0) * uRes.y);
  float beat = 0.55 + 0.45 * step(0.5, fract(uTime * 0.8));
  col += exp(-d * d * 0.06) * beat * uNight * vec3(1.0, 0.82, 0.62) * 0.9;
  return col;
}

void main() {
  vec2 screen = vec2(vUv.x, 1.0 - vUv.y);
  vec2 uv = uCenter + (screen - 0.5) * uExt;

  // depth parallax, refined a couple of times so edges stay put
  vec2 uvP = uv;
  for (int i = 0; i < 3; i++) uvP = parallax(uv, texture2D(uDepth, uvP).r);

  // the curtains sway in place, anchored at the rod
  float sw = texture2D(uSway, uvP).r;
  if (sw > 0.002) {
    for (int i = 0; i < ${MAX_SWAYS}; i++) {
      if (i >= uSwayCount) break;
      vec4 bx = uSwayA[i];
      if (uvP.x < bx.x || uvP.x > bx.z || uvP.y < bx.y || uvP.y > bx.w) continue;
      vec4 pv = uSwayB[i];
      vec4 cc = uSwayC[i];
      float w = clamp(abs(uvP.y - pv.y) / pv.z, 0.0, 1.0);
      w *= w;
      w *= 1.0 - smoothstep(cc.z * 1.02, cc.z * 1.06, texture2D(uDepth, uvP).r); // not what stands in front
      float s = sin(uTime * cc.x + cc.y) + 0.35 * sin(uTime * cc.x * 2.3 + cc.y + uvP.y * 40.0);
      uvP.x -= pv.w * s * w * sw;
    }
  }

  vec3 from = texture2D(uFrom, uvP).rgb;
  vec3 to = texture2D(uTo, uvP).rgb;
  if (uSharpAmt.x + uSharpAmt.y > 0.001) {
    float y = (uvP.y - uSharpPart.x) / (uSharpPart.y - uSharpPart.x);
    float inside = uSharpPart.y - uSharpPart.x > 0.999 ? 1.0 : smoothstep(0.0, 0.02, y) * smoothstep(0.0, 0.02, 1.0 - y);
    vec3 sharp = texture2D(uSharp, vec2(uvP.x, y)).rgb;
    from = mix(from, sharp, uSharpAmt.x * inside);
    to = mix(to, sharp, uSharpAmt.y * inside);
  }
  vec3 col = mix(from, to, uBlend);

  float glass = texture2D(uGlass, uvP).r;
  if (glass > 0.01) col = mix(col, city(col, uvP), glass);

  // Lamps and screens. Their light is already in the picture, so this only makes
  // it breathe: a little brighter, a little dimmer, never washed out.
  vec2 ph = uvP * vec2(uAspect, 1.0);
  float lit = 0.0;
  for (int i = 0; i < ${MAX_GLOWS}; i++) {
    if (i >= uGlowCount) break;
    vec4 g = uGlowA[i];
    vec4 gb = uGlowB[i];
    float d = length(ph - g.xy * vec2(uAspect, 1.0)) / g.z;
    float f = exp(-d * d * 2.2);
    float fi = float(i);
    float k = 0.6 * sin(uTime * 0.9 + fi * 2.0);
    if (gb.w > 0.5 && gb.w < 1.5) k = 2.0 * noise(vec2(uTime * 1.7, fi * 5.0)) - 1.0;
    else if (gb.w > 1.5) k = 0.75 * sin(uTime * 1.6 + fi * 1.9) + 0.25 * sin(uTime * 5.1 + fi);
    col *= 1.0 + gb.rgb * g.w * f * k;
    lit += g.w * f;
  }

  // hovered object: lift it a touch and give it a soft rim of light
  vec4 hm = texture2D(uHover, uvP);
  col *= 1.0 + 0.22 * hm.r * uHoverAmt;
  col += vec3(1.0, 0.92, 0.8) * max(hm.g - hm.r, 0.0) * 0.3 * uHoverAmt;

  // dust drifting where the light falls
  float bright = smoothstep(0.3, 0.62, dot(col, vec3(0.299, 0.587, 0.114)));
  float show = clamp(bright + lit * 5.0, 0.0, 1.0) * (1.0 - glass);
  if (show > 0.02) {
    for (int i = 0; i < 30; i++) {
      float fi = float(i);
      vec2 base = vec2(hash(fi * 3.1), hash(fi * 7.7));
      vec2 mp = fract(base + vec2(0.006 * sin(uTime * 0.3 + fi), -uTime * (0.002 + 0.003 * hash(fi))));
      float md = length((uvP - mp) * vec2(uAspect, 1.0) * uRes.y);
      col += (1.0 - smoothstep(0.6, 1.8, md)) * show * vec3(1.0, 0.92, 0.78) * 0.45;
    }
  }

  float v = length((vUv - 0.5) * vec2(1.0, 0.85));
  col *= 1.0 - smoothstep(0.4, 0.95, v) * 0.3;
  col += (grain(vUv * uRes + fract(uTime * 7.0) * 100.0) - 0.5) * 0.03;

  gl_FragColor = vec4(col, 1.0);
}
`
