/**
 * The window of the gate that is gone through, as it hangs in the water between the two places (2026-12-29; docs/VEIL.md): the same window as in the world
 * (../shaders/gateWindow.ts), seen by an eye of its own (gate.ts), so that it goes on from where it was walked into, with the land beyond it clear and deep all the
 * while; its rim an ember that takes light from the threshold up both sides as that land is made; and we go through it. Whoever walked in is seen to walk on in it, from pictures taken
 * of them on their way (walker.ts). Drawn into a sheet of its own: in the opening
 * its colour as it is shown, and 1; about it, in red, how much light it throws into the water. GLSL only; picture.ts draws it.
 */

import { WINDOW_GLSL } from '../shaders/gateWindow';
import { TONE_GLSL } from '../shaders/tone';
import { GATE_MIDDLE } from './figures';

export const PANE = `#version 300 es
precision highp float; precision highp int;
#define texture2D texture
in vec2 uv; out vec4 o;
uniform float rows, front, skin_, past, ember;
uniform vec3 stands;  // the eye, in the gate's own room
uniform mat3 rays;    // what turns a place in the picture into the way it looks there
uniform vec4 rim;     // how much of the edge has taken light; and a beat that runs up it: where, how strong, how long
uniform sampler2D tOff; uniform vec4 off_; uniform float reach;   // how far off the opening a point is (figures.ts offEdge): the box that is kept over, and 1 over its sides; and the farthest
uniform highp sampler2DArray tThem; // whoever walks on in that land: their pictures, a stride of them from each side (render/walkSheet.ts), as they are shown in the world and black where they are not
uniform vec4 middle_; // the middle of their picture in the room beyond; and how far from it they reach toward the eye (m; 0: nobody walks there)
uniform vec4 card;    // how wide and how high it is (m); and which pictures are seen: the one from the side nearest on this hand, and the one on the other
uniform vec4 blend_;  // how much of the other; how far they have come to a stand; the picture of them standing, and the one after it as they are on the far side; how far they have come to that
uniform vec3 shade_, still_; // what that land's light makes of them by now, and of the picture of them standing (which was taken in it)
uniform float levels; // how many levels each of their colours is shown in (charLevels in data/tuning.ts)
uniform float gamma;  // what the world's picture is raised to as it is shown
${WINDOW_GLSL}
${TONE_GLSL}
float bayer4(vec2 p) {
  const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  ivec2 q = ivec2(mod(p, 4.0));
  return (m[q.x + q.y * 4] + 0.5) / 16.0;
}
/** One of their pictures at uv: as much of it as one pixel here takes in (\`wide\` of its own). */
vec4 pictured(vec2 uv, float layer, float wide) {
  int n = int(clamp(ceil(wide * 0.5), 1.0, 4.0));
  vec2 each = wide / vec2(textureSize(tThem, 0).xy);
  vec4 sum = vec4(0.0);
  for (int i = 0; i < n * n; i++) sum += textureLod(tThem, vec3(uv + ((vec2(i % n, i / n) + 0.5) / float(n) - 0.5) * each, layer), 0.0);
  return sum / float(n * n);
}
/** They stand on a card through their middle that is turned to the eye, as they were pictured. */
vec4 themAt(vec3 from, vec3 way, float side) {
  vec4 them = vec4(0.0);
  float hides = 1e3;
  if (middle_.w > 0.0) {
    vec3 ahead = normalize(middle_.xyz - vec3(-side * stands.x, stands.y, -side * stands.z)), right = normalize(cross(ahead, vec3(0.0, 1.0, 0.0))), up = cross(right, ahead);
    vec3 at = from + way * dot(middle_.xyz - from, ahead) / max(dot(way, ahead), 0.05), off = at - middle_.xyz;
    vec2 uv = vec2(dot(off, right), dot(off, up)) / card.xy + 0.5;
    float deep = dot(middle_.xyz - vec3(-side * stands.x, stands.y, -side * stands.z), ahead);
    if (all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0))) && landOut > at.z - middle_.w) { // (what of that land stands before them hides them)
      bool there = blend_.w > bayer4(gl_FragCoord.xy), halt = there || blend_.y > bayer4(gl_FragCoord.xy);
      float layer = there ? blend_.z + 1.0 : halt ? blend_.z : blend_.x > bayer4(gl_FragCoord.yx + 2.0) ? card.w : card.z;
      vec4 c = pictured(uv, layer, deep * length(rays[0]) / card.y * float(textureSize(tThem, 0).y));
      if (c.a > 0.5) {
        them = vec4(c.rgb / c.a * (halt ? still_ : shade_), 1.0);
        hides = at.z;
      }
    }
  }
  wickAt(from, way, hides);
  return them;
}
/** The window as it is shown: its light toned, and whoever is in it as they are shown in the world, in as few colours. */
vec4 shown(vec3 col) {
  vec3 land_ = pow(toneMap(col), vec3(gamma));
  if (theirs.a <= 0.0) return vec4(land_, 1.0);
  return vec4(land_ + pow(floor(sqrt(max(theirs.rgb, 0.0)) * levels + bayer4(gl_FragCoord.xy)) / levels, vec3(2.0)), 1.0);
}
void main() {
  vec3 look = rays * vec3(gl_FragCoord.x, rows - gl_FragCoord.y, 1.0);
  o = vec4(0.0);
  if (look.z * front > -1e-3) { // (away from it)
    if (past <= 0.0) return;
    look.z = -1e-3 * front;
  }
  float deep = -stands.z / look.z;
  vec2 p = stands.xy + look.xy * deep;
  if (past > 0.0) { // we are through: there is only the land
    o = shown(windowAt(p, normalize(look), front, 9.0, 0.0, 0.0, 0.0, past));
    return;
  }
  float d = inside(p), lick = lickAt(p);
  float at = texture2D(tOutline, (p - uOutline.xy) * uOutline.zw).g, beat = (at - rim.y) / rim.w;
  float lit = smoothstep(0.02, -0.02, at - rim.x * 1.04 + 0.02) * (0.85 + 0.15 * sin(at * 61.0 + uTime * 2.0));
  float kindled = ember + (1.0 - ember) * lit + rim.z * exp(-beat * beat);
  if (d + lick >= 0.015) {
    o = shown(windowAt(p, normalize(look), front, d, lick, kindled, skin_, 0.0));
    return;
  }
  // What it throws into the water lies close about the opening, uneven and never still: no star, and nothing that is brighter than what is seen in it.
  vec2 way = normalize(p - vec2(0.0, ${GATE_MIDDLE.toFixed(3)}));
  float off = texture2D(tOff, (p - off_.xy) * off_.zw).r * reach, metre = 1.0 / (length(rays[0]) * deep); // how large one is there (pixels)
  float uneven = 0.45 + 1.1 * mix(vnoise(way * 2.1 + vec2(uTime * 0.09, 3.0 - uTime * 0.05)), vnoise(way * 5.3 + off * 0.35 - vec2(uTime * 0.13, uTime * 0.07)), 0.4);
  float wide = mix(0.15, 1.0, smoothstep(0.3, 4.0, abs(stands.z))); // (close by it, what lies beside the opening is beside us)
  float v = uneven * wide * (1.0 + 0.5 * min(uFlare, 1.0)) * (0.23 * exp(-off / 0.45) + 0.16 * exp(-off / 1.9)) * smoothstep(reach, reach * 0.6, off) + min(kindled, 1.0) * 0.24 * exp(min(d + lick, 0.0) * metre / 2.8);
  v = v < 0.45 ? v : 0.45 + 0.24 * (1.0 - exp((0.45 - v) / 0.24)); // (it keeps the colour of the land's light: white is only where the beat goes by)
  o.r = v + max(kindled - 1.0, 0.0) * 0.3 * exp(min(d + lick, 0.0) * metre / 2.8);
}`;
