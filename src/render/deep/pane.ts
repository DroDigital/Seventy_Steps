/**
 * The window of the gate that is gone through, as it hangs in the water between the two places (2026-12-29; docs/VEIL.md): the same window as in the world
 * (../shaders/gateWindow.ts), seen by an eye of its own (gate.ts), so that it goes on from where it was walked into, with the land beyond it clear and deep all the
 * while; its rim an ember that takes light from the threshold up both sides as that land is made; and we go through it. Drawn into a sheet of its own: in the opening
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
${WINDOW_GLSL}
${TONE_GLSL}
vec4 themAt(vec3 from, vec3 way, float side) { return vec4(0.0); }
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
    o = vec4(toneMap(windowAt(p, normalize(look), front, 9.0, 0.0, 0.0, 0.0, past)), 1.0);
    return;
  }
  float d = inside(p), lick = lickAt(p);
  float at = texture2D(tOutline, (p - uOutline.xy) * uOutline.zw).g, beat = (at - rim.y) / rim.w;
  float lit = smoothstep(0.02, -0.02, at - rim.x * 1.04 + 0.02) * (0.85 + 0.15 * sin(at * 61.0 + uTime * 2.0));
  float kindled = ember + (1.0 - ember) * lit + rim.z * exp(-beat * beat);
  if (d + lick >= 0.015) {
    o = vec4(toneMap(windowAt(p, normalize(look), front, d, lick, kindled, skin_, 0.0)), 1.0);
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
