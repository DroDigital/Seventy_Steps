/**
 * The films' print (2026-12-25, asked for: nothing flat, plastic, washed out, too bright or crude, and every scene of one piece). What the post pass
 * leaves is taken as a negative and printed: the lens's depth of field, the glow a bright thing throws back through the stock (halation), the
 * modelling of light over a hand's breadth brought up, a film's curve (a toe that holds its blacks, a shoulder nothing bright climbs over),
 * colours that grow denser and not lighter as they deepen, cool in the shadows and warm in the lights, the lens's falloff, and grain.
 * Its edges are drawn out smooth first (after Lottes's FXAA). One pass over the picture, in the picture's own pixels, which are finer than the game's (data/filmStock.ts).
 */

import { TONE_GLSL } from './tone';

export const FINISH_VERT = /* glsl */ `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const FINISH_FRAG = /* glsl */ `
uniform sampler2D tPicture;
uniform sampler2D tScene; // what the post pass made it from, with none of its patterns
uniform sampler2D tDepth;
uniform sampler2D tShade; // how much of its light a place keeps that lies close under another thing (shaders/filmShade.ts)
uniform sampler2D tGlow; // what shines, spread wide (render/bloom.ts)
uniform vec2 uRes;
uniform mat4 uProjInv;
uniform float uBeat; // the frame of film it is, twenty-four a second
uniform vec3 uLens; // metres to what is sharp, how wide the lens is open (a share of the picture's height), and how far from it still counts as sharp
uniform vec4 uPrint; // exposure, contrast about uPivot, the most a white reaches, how much colour is kept
uniform float uPivot;
uniform vec3 uCool; // over the shadows...
uniform vec3 uWarm; // ...and over the lights
uniform vec4 uStock; // halation, local contrast, colour density, grain
uniform float uKeen; // how much finer than drawn what is sharp is printed
uniform vec2 uFall; // how much light the corners lose, and how far the colours part there (a share of the height)

${TONE_GLSL}
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float metres(vec2 uv) {
  vec4 v = uProjInv * vec4(uv * 2.0 - 1.0, texture(tDepth, uv).r * 2.0 - 1.0, 1.0);
  return -v.z / v.w;
}

// How wide a point at z metres is spread, 0..1 of the lens's widest.
float spread(float z) {
  return clamp((abs(z - uLens.x) / max(z, 0.05) - uLens.z) * 1.4, 0.0, 1.0);
}

vec3 taken(vec2 uv) { // the picture through the glass: the colours a little apart toward the corners
  vec2 off = (uv - 0.5) * dot(uv - 0.5, uv - 0.5) * uFall.y;
  return vec3(texture(tPicture, uv + off).r, texture(tPicture, uv).g, texture(tPicture, uv - off).b);
}

vec3 shoulder(vec3 c) {
  float room = uPrint.z - 0.42;
  return min(c, vec3(0.42)) + room * (1.0 - exp(-max(c - 0.42, 0.0) / room));
}

// An edge of a form, where a step nearer or farther breaks: a pattern painted on a thing is none, however strong it is.
float edgeAt(vec2 uv, float z) {
  vec2 px = 1.0 / uRes;
  float e = metres(uv + vec2(px.x, 0.0)), w = metres(uv - vec2(px.x, 0.0)), n = metres(uv + vec2(0.0, px.y)), s = metres(uv - vec2(0.0, px.y));
  return smoothstep(0.0025, 0.007, max(abs(e + w - 2.0 * z), abs(n + s - 2.0 * z)) / max(z, 0.05));
}

// A stair of pixels along an edge drawn out into a line: the picture read along it, as far as it is steep (after Lottes's FXAA).
vec3 lined(vec2 uv, vec3 own) {
  vec2 h = 0.5 / uRes;
  float ln = dot(taken(uv + h), LUMA), ls = dot(taken(uv - h), LUMA), le = dot(taken(uv + vec2(h.x, -h.y)), LUMA), lw = dot(taken(uv + vec2(-h.x, h.y)), LUMA), here = dot(own, LUMA);
  float low = min(here, min(min(ln, ls), min(le, lw))), high = max(here, max(max(ln, ls), max(le, lw)));
  if (high - low < max(0.03, 0.12 * high)) return own;
  vec2 along = vec2(-((lw + ln) - (ls + le)), (lw + ls) - (ln + le));
  float least = 1.0 / (min(abs(along.x), abs(along.y)) + max((ln + ls + le + lw) * 0.03, 0.008));
  along = clamp(along * least, vec2(-8.0), vec2(8.0)) / uRes;
  vec3 near = 0.5 * (taken(uv + along * (1.0 / 3.0 - 0.5)) + taken(uv + along * (2.0 / 3.0 - 0.5)));
  vec3 wide = near * 0.5 + 0.25 * (taken(uv - along * 0.5) + taken(uv + along * 0.5));
  float l = dot(wide, LUMA);
  return l < low || l > high ? near : wide;
}

const float LEAST = 0.02;
vec3 drawn(vec2 uv) {
  return toneMap(max(texture(tScene, uv).rgb, 0.0)) + LEAST;
}

// What stands here. The pass before this one shades by a pattern of four by four: what it made of the scene, over one whole block of it, is put on the scene as it was drawn
// here, so that the pattern goes and nothing painted does. Then the shade of close things over the same block, none taken from across an edge; and what is finer than its four
// neighbours is brought up, but no further than they reach.
vec3 still(vec2 uv, float z, out float shade) {
  vec2 px = 1.0 / uRes;
  vec3 made = vec3(0.0), from = vec3(1e-4);
  float sum = 0.0, count = 1e-4;
  for (int y = 0; y < 4; y++)
    for (int x = 0; x < 4; x++) {
      vec2 at = uv + (vec2(float(x), float(y)) - 1.0) * px;
      float w = smoothstep(0.05, 0.01, abs(metres(at) - z) / max(z, 0.05));
      made += w * (texture(tPicture, at).rgb + LEAST);
      from += w * drawn(at);
      sum += w * texture(tShade, at).r;
      count += w;
    }
  shade = count > 0.5 ? sum / count : 1.0;
  vec3 own = drawn(uv);
  vec3 share = made / from;
  vec3 e = drawn(uv + vec2(px.x, 0.0)), w = drawn(uv - vec2(px.x, 0.0)), n = drawn(uv + vec2(0.0, px.y)), s = drawn(uv - vec2(0.0, px.y));
  vec3 low = min(own, min(min(e, w), min(n, s))), high = max(own, max(max(e, w), max(n, s)));
  vec3 keen = clamp(own + uKeen * (own - 0.25 * (e + w + n + s)), low * 0.9, high * 1.1);
  float edge = edgeAt(uv, z);
  vec3 fine = count > 1.5 ? keen * share - LEAST : texture(tPicture, uv).rgb;
  return edge > 0.01 ? mix(fine, lined(uv, texture(tPicture, uv).rgb), edge) : fine;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float ratio = uRes.y / uRes.x;
  float turn = hash(vec3(gl_FragCoord.xy, 7.0)) * 6.2832;

  // 1. Depth of field: thirty points over the lens, each counted by whether its own spread reaches here.
  float z = metres(uv);
  float here = spread(z);
  float shade;
  vec3 sum = still(uv, z, shade);
  float weight = 1.0;
  if (uLens.y > 0.0) {
    for (int i = 0; i < 30; i++) {
      float k = sqrt((float(i) + 0.5) / 30.0);
      float a = float(i) * 2.399963 + turn * 0.35;
      vec2 at = uv + vec2(cos(a) * ratio, sin(a)) * k * uLens.y;
      float there = metres(at);
      float reach = spread(there);
      if (there > z) reach = min(reach, here * 1.3); // (what lies behind does not wash over the edge of what is sharp)
      float w = smoothstep(k - 0.12, k + 0.12, reach);
      vec3 c = taken(at);
      w *= 1.0 + 1.6 * smoothstep(0.55, 0.95, dot(c, LUMA)); // a light far out of focus opens into a disc
      sum += c * w;
      weight += w;
    }
  }
  vec3 c = sum / weight;

  // And what lies close under another thing loses its light, but not what shines of itself.
  c *= mix(shade, 1.0, smoothstep(0.5, 0.95, dot(c, LUMA)));

  // 2. The modelling of light over a hand's breadth: what is a little darker than what is about it is printed darker.
  float around = 0.0;
  for (int i = 0; i < 14; i++) {
    float k = sqrt((float(i) + 0.5) / 14.0);
    float a = float(i) * 2.399963 + turn;
    around += dot(texture(tPicture, uv + vec2(cos(a) * ratio, sin(a)) * k * 0.055).rgb, LUMA);
  }
  around /= 14.0;
  float l = dot(c, LUMA);
  c *= 1.0 + uStock.y * clamp((l - around) / (around + 0.12), -0.55, 0.55);

  // 3. Halation: the light that goes through the stock and comes back red.
  c += texture(tGlow, uv).rgb * vec3(1.0, 0.34, 0.12) * uStock.x * (1.0 - min(c, vec3(1.0)));

  // 4. The print: exposure, a curve about its middle, and a shoulder.
  c *= uPrint.x;
  vec3 to = max(c, 0.0) / uPivot;
  c = uPivot * pow(to, mix(vec3(uPrint.y), vec3(1.0), smoothstep(1.0, 2.4, to)));
  float most = max(max(c.r, c.g), max(c.b, 1e-4));
  c = mix(shoulder(c), c * (shoulder(vec3(most)).r / most), 0.7); // (mostly by its brightest colour, so that skin in the sun stays skin)

  // 5. Colour: kept by a share, denser where it is strong, cool below and warm above.
  l = dot(c, LUMA);
  c = max(mix(vec3(l), c, uPrint.w), 0.0);
  float strong = max(max(c.r, c.g), c.b) - min(min(c.r, c.g), c.b);
  c *= 1.0 - uStock.z * strong * strong;
  c *= mix(uCool, uWarm, smoothstep(0.03, 0.5, l));

  // 6. The lens's falloff, then grain: most in the middle tones, none in a clear black, and a little of its own in each colour.
  vec2 off = (uv - 0.5) * vec2(1.0, 0.86);
  c *= 1.0 - uFall.x * smoothstep(0.05, 0.62, dot(off, off) * 1.9);
  vec3 p = vec3(gl_FragCoord.xy, uBeat);
  float g = hash(p) + hash(p + 19.7) + hash(p + 47.1) - 1.5;
  vec3 own = vec3(hash(p + 3.1), hash(p + 5.7), hash(p + 9.2)) - 0.5;
  l = dot(c, LUMA);
  c += (g + 0.45 * own) * uStock.w * sqrt(max(l, 0.0)) * (1.0 - 0.75 * l);
  gl_FragColor = vec4(max(c, 0.0) + (hash(p + 71.3) - 0.5) / 255.0, 1.0);
}
`;
