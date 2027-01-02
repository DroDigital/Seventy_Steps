/**
 * The rain (2026-12-31; docs/RAIN.md; the numbers: data/rainTuning.ts RAIN): what falls, what leaps up where it lands and what drips from the eaves, all of it
 * placed here, by the graphics card, from the time and the wind. Drawn into a picture of its own (render/rainPass.ts), its colour already weighed by its alpha,
 * which the post pass lays over the mist: a drop is dimmed by the mist before it, and not by what stands behind.
 *  - What falls: a ribbon from where a drop is to where it was as the shutter opened, by its own way and the lens's, never thinner than a pixel.
 *  - Its light: a drop is a lens. It gives most of a light on, bent: a lamp behind the rain fills it, one behind one's back hardly shows it.
 *  - Where it lands: a crown of drops off stone, a drop thrown high off water, where the puddle's own ring opens and as it opens (shaders/puddle.ts dropIn);
 *    lifted onto whatever keeps the rain off there: a roof, a wall, a cart.
 */

import { RAIN, RINGS } from '../../data/rainTuning';
import { LAMP_SLOTS, LANTERN_GLSL, WINDOW_LIGHT_GLSL } from './common';
import { CELL_GLSL, NOISE_GLSL } from './noise';
import { PUDDLE_LEVEL_GLSL, RAIN_CELLS_GLSL } from './puddle';
import { SHELTER_GLSL } from './shelter';
import { WINDOW_LIGHT_GLSL as WINDOW_SPILL_GLSL } from './windowLight';

const f = (x: number): string => x.toFixed(5);
const R = RAIN;
const L = R.light;

/** What every kind of it shares in the vertex stage: the lights, the mist before a drop, and the ribbon. */
const RAIN_SHARED_GLSL = /* glsl */ `
precision highp float;
precision highp sampler2D;
uniform float uTime;
uniform vec3 uCamPos;
uniform vec2 uPixels; // the picture's height in pixels, and the pixels a metre covers a metre off
uniform vec3 uAmbient;
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform float uMoonRound; // (worldMaterial.ts)
uniform vec3 uFogColor;
uniform vec4 uFog;
uniform vec4 uFogAir;
uniform vec2 uFogStart;
uniform vec4 uLamps[${LAMP_SLOTS}];
uniform vec3 uLampColors[${LAMP_SLOTS}];
uniform vec4 uLampWindows[${LAMP_SLOTS}];
${LANTERN_GLSL}
${WINDOW_LIGHT_GLSL}
${WINDOW_SPILL_GLSL}
${NOISE_GLSL}
${CELL_GLSL}
${SHELTER_GLSL}
varying vec4 vRain; // its colour, and how much there is of it
varying vec2 vAt; // across it and along

const vec4 AWAY = vec4(0.0, 0.0, 2.0, 1.0);

// What a drop gives on to the eye of a light it is reached by along \`from\` (from the drop to the light), seen along \`eye\` (from the drop to the eye).
float through(vec3 from, vec3 eye) {
  return ${f(L.all)} + ${f(L.through)} * pow(max(-dot(from, eye), 0.0), ${f(L.tight)});
}

vec3 rainLight(vec3 p, vec3 eye) {
  vec3 sum = uAmbient * ${f(L.sky)} + uFogColor * ${f(L.haze)} + uLightColor * uMoonRound * ${f(L.moon)} * through(uLightDir, eye); // (the low moon is stronger than the one the rain was drawn under: a drop takes what it took)
  vec3 to = uLanternPos - p;
  float d = length(to);
  sum += uLanternColor * lanternFalloff(d) * ${f(L.lantern)} * through(to / max(d, 0.01), eye);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    if (l.w <= 0.0) continue;
    to = l.xyz - p;
    d = length(to);
    if (d >= l.w) continue;
    float x = d / l.w, win = 1.0 - x * x * x * x;
    sum += uLampColors[i] * win * win / (1.0 + uLanternDecay * (1.0 - uLampPlane[i].y) * d * d) * ${f(L.lamp)} * through(to / max(d, 0.01), eye) * windowLight(i, p) * windowLightAt(p, l.xyz, uLampWindows[i]);
  }
  float own = max(max(sum.r, sum.g), max(sum.b, 1e-4)), room = ${f(R.bright[1] - R.bright[0])};
  if (own > ${f(R.bright[0])}) sum *= (${f(R.bright[0])} + room * (1.0 - exp((${f(R.bright[0])} - own) / room))) / own;
  return sum * vec3(${R.tint.map(f).join(', ')});
}

// The share of a drop's light that the mist between it and the lens lets through: the low mist and the haze, without their banks.
float clearTo(vec3 p, float d) {
  float gone = max(d - 0.5 * (uFogStart.x + uFogStart.y), 0.0);
  float a = max(uCamPos.y - uFog.z, 0.0), b = max(p.y - uFog.z, 0.0);
  float low = uFog.x * 0.5 * (exp(-a / uFog.y) + exp(-b / uFog.y));
  return exp(-(low + uFogAir.x) * gone);
}

// The corner \`q\` (x -1..1 across, y 0..1 along) of a ribbon from a to b, wide metres across and a pixel at the least; in thin, how much of that width is its own.
vec4 ribbon(vec3 a, vec3 b, float wide, vec2 q, out float thin) {
  vec4 va = viewMatrix * vec4(a, 1.0), vb = viewMatrix * vec4(b, 1.0);
  if (va.z > -0.15 || vb.z > -0.15) { thin = 0.0; return AWAY; }
  vec2 way = vb.xy / vb.z - va.xy / va.z;
  way = length(way) > 1e-6 ? normalize(way) : vec2(0.0, 1.0);
  vec4 at = mix(va, vb, q.y);
  float pixels = wide * uPixels.y / -at.z;
  float shown = clamp(pixels, ${f(R.least)}, max(${f(R.least)}, ${f(R.most)} * uPixels.x));
  thin = max(pixels / shown, ${f(R.faint)});
  at.xy += vec2(-way.y, way.x) * q.x * 0.5 * (shown + 0.8) / uPixels.y * -at.z;
  return projectionMatrix * at;
}
`;

const classes = R.speeds.length;

/** The drops: aSeed, a place in its box and a number of its own; aLayer, its box and its place in the order they come in as the rain thickens. */
export const RAIN_FALL_VERT = /* glsl */ `
${RAIN_SHARED_GLSL}
attribute vec4 aSeed;
attribute vec2 aLayer;
uniform vec4 uBox[${R.layers.length}]; // the box's corner from the lens, and its side
uniform vec3 uShift[${R.layers.length * classes}]; // how far the drops of a box have fallen, by how fast they fall, about its corner
uniform vec3 uStreak[${classes}]; // from where a drop is to where it was as the shutter opened
uniform vec2 uDrop[${R.layers.length}]; // how wide, how plain
uniform float uFalling; // the share of the drops that fall
uniform vec2 uWindDir;

void main() {
  int layer = int(aLayer.x + 0.5), kind = int(aSeed.w * ${f(classes - 0.001)});
  float side = uBox[layer].w;
  vec3 own = mod(aSeed.xyz * side + uShift[layer * ${classes} + kind], side);
  vec3 p = uCamPos + uBox[layer].xyz + own;
  vAt = position.xy;
  gl_Position = AWAY;
  vRain = vec4(0.0);
  float curtain = vnoise((p.xz - uWindDir * uTime * ${f(R.curtain.drift)}) * ${f(R.curtain.size)});
  if (aLayer.y > uFalling * mix(${f(R.curtain.least)}, 1.0, smoothstep(0.25, 0.7, curtain))) return;
  vec3 eye = uCamPos - p;
  float d = length(eye);
  vec2 rim = min(own.xz, side - own.xz) / side;
  float share = smoothstep(${f(R.near[0])}, ${f(R.near[1])}, d) * smoothstep(0.0, 0.1, min(rim.x, rim.y)) * clearTo(p, d);
  if (share < 0.02 || shelterOver(p) > 0.0) return;
  float thin;
  gl_Position = ribbon(p, p + uStreak[kind], uDrop[layer].x, position.xy, thin);
  vRain = vec4(rainLight(p, eye / max(d, 0.01)), uDrop[layer].y * share * thin);
}
`;

export const RAIN_FALL_FRAG = /* glsl */ `
precision highp float;
uniform highp sampler2D tDepth;
varying vec4 vRain;
varying vec2 vAt;
void main() {
  if (gl_FragCoord.z > texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r) discard;
  float a = vRain.a * (1.0 - vAt.x * vAt.x) * smoothstep(0.0, 0.12, vAt.y) * (1.0 - 0.75 * vAt.y); // brightest at its head
  gl_FragColor = vec4(vRain.rgb * a, a * ${f(R.cover)});
}
`;

const grids = R.land.grids.map((k) => RINGS.layers[k]!);

/** What leaps up: aCell, the cell of the rings' grid it is of and which grid; aGround, the ground there (its height, how much water it holds, its upright share, how hard it is). */
export const RAIN_LAND_VERT = /* glsl */ `
${RAIN_SHARED_GLSL}
attribute vec3 aCell;
attribute vec4 aGround;
uniform float uWet;
uniform float uSoak;
uniform float uDamp;
uniform float uRain;
${PUDDLE_LEVEL_GLSL}
${RAIN_CELLS_GLSL}
varying vec4 vLeap; // seconds since it landed, whether on water, a number of its own, and how much of a metre a pixel covers there

void main() {
  gl_Position = AWAY;
  vRain = vec4(0.0);
  vLeap = vec4(0.0);
  vAt = position.xy;
  if (aGround.w <= 0.0) return;
  bool wide = aCell.z < 0.5;
  float size = wide ? ${f(grids[0]!.cell)} : ${f(grids[1]!.cell)};
  vec2 cs = wide ? vec2(${f(Math.cos(grids[0]!.turn))}, ${f(Math.sin(grids[0]!.turn))}) : vec2(${f(Math.cos(grids[1]!.turn))}, ${f(Math.sin(grids[1]!.turn))});
  vec2 at;
  float age, secs;
  if (!dropIn(ivec2(floor(aCell.xy + 0.5)), wide ? ${f(grids[0]!.reach)} : ${f(grids[1]!.reach)}, wide ? ${f(grids[0]!.lasts)} : ${f(grids[1]!.lasts)}, min(uRain, 1.4), at, age, secs) || secs > ${f(R.land.lasts)}) return;
  vec2 q = (aCell.xy + 0.5 + at) * size;
  vec3 p = vec3(cs.x * q.x - cs.y * q.y, aGround.x + 0.01, cs.y * q.x + cs.x * q.y);
  float over = shelterOver(p);
  float wet = 0.0, hard = aGround.w;
  if (over > 0.0) { // (it lands on that, and not under it)
    p -= uShelter.yzw * over;
    hard = 0.8;
  } else wet = smoothstep(${f(0.5)}, ${f(0.8)}, puddleLevel(p.xz, aGround.z, aGround.y, 0.0));
  vec3 eye = uCamPos - p;
  float d = length(eye);
  float share = max(hard, wet) * smoothstep(0.8, 1.6, d) * (1.0 - smoothstep(${f(R.land.across * 0.36 * grids[0]!.cell)}, ${f(R.land.across * 0.5 * grids[0]!.cell + R.land.ahead)}, d)) * clearTo(p, d);
  if (share < 0.02) return;
  float grown = 0.75 + 0.5 * hash12(aCell.xy + 1.3);
  vec4 view = viewMatrix * vec4(p, 1.0);
  view.xy += vec2(position.x * 0.5 * ${f(R.land.wide)}, 0.0) * grown + (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xy * (position.y * 1.15 - 0.1) * ${f(R.land.high)} * grown;
  gl_Position = projectionMatrix * view;
  vRain = vec4(rainLight(p + vec3(0.0, 0.05, 0.0), eye / d), share);
  vLeap = vec4(secs, wet, fract(at.x * 91.7 + at.y * 37.3), -view.z / uPixels.y / grown); // (its own by where in its cell it fell: the same for as long as it is seen)
}
`;

export const RAIN_LAND_FRAG = /* glsl */ `
precision highp float;
uniform highp sampler2D tDepth;
varying vec4 vRain;
varying vec2 vAt;
varying vec4 vLeap;

float bead(vec2 p, vec2 at, float r) { // a drop of radius r, and never less than a pixel, but so much fainter
  float px = vLeap.w, shown = max(r, 0.6 * px);
  return (1.0 - smoothstep(shown - 0.5 * px, shown + 0.6 * px, length(p - at))) * min(1.0, 0.35 + r / shown);
}

void main() {
  if (gl_FragCoord.z > texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r + 0.00002) discard;
  float s = vLeap.x, own = vLeap.z;
  vec2 p = vec2(vAt.x * 0.5 * ${f(R.land.wide)}, (vAt.y * 1.15 - 0.1) * ${f(R.land.high)});
  float a = 0.0;
  for (int i = 0; i < 6; i++) { // the crown: six drops thrown out and up, that fall back
    float k = float(i), side = (k - 2.5) / 2.5, u = fract(own * 7.0 + k * 0.618);
    vec2 v = vec2(side * (0.28 + 0.2 * u), 0.75 + 0.55 * u) * mix(1.0, 0.75, vLeap.y);
    a = max(a, bead(p, v * s - vec2(0.0, 4.9 * s * s), 0.0035 + 0.003 * u));
  }
  float px = vLeap.w;
  a = max(a, (1.0 - smoothstep(0.02 + 0.35 * s, 0.03 + 0.35 * s + px, abs(p.x))) * (1.0 - smoothstep(0.004, 0.012 + px, abs(p.y))) * (1.0 - smoothstep(0.0, 0.09, s)) * 0.8); // the sheet at its foot, as it strikes
  if (vLeap.y > 0.0 && own > 0.4) { // on water: the hollow closes, and throws a column up with a drop at its head (not every one: they stood about like candles)
    float t = max(s - 0.07, 0.0), tall = (0.6 + 0.4 * own) * t - 4.9 * t * t;
    float girth = mix(0.006, 0.0015, clamp(p.y / max(tall, 0.001), 0.0, 1.0));
    float column = (1.0 - smoothstep(girth, girth + px, abs(p.x))) * min(1.0, 0.3 + girth / (0.6 * px)) * step(0.0, p.y) * (1.0 - smoothstep(tall - px, tall + 0.2 * px, p.y)) * 0.7;
    a = max(a, vLeap.y * max(column * step(0.001, tall), bead(p, vec2(0.0, tall + 0.012), 0.007) * step(0.005, tall)));
  }
  a *= vRain.a * step(-0.008, p.y);
  if (a < 0.01) discard;
  gl_FragColor = vec4(vRain.rgb * a * 1.25, a * ${f(R.cover)});
}
`;

/** What drips from the eaves: aCell, a cell of the ground's grid, and the ground's height there. */
export const RAIN_DRIP_VERT = /* glsl */ `
${RAIN_SHARED_GLSL}
attribute vec3 aCell;
uniform float uDripping; // the seconds between two drops off an edge
void main() {
  gl_Position = AWAY;
  vRain = vec4(0.0);
  vAt = position.xy;
  if (uShelter.x < 0.5 || aCell.z < -900.0) return;
  float own = cellHash(ivec2(floor(aCell.xy + 0.5)), 5);
  vec3 open = vec3((aCell.x + own) * ${f(R.drip.cell)}, aCell.z, (aCell.y + fract(own * 17.0)) * ${f(R.drip.cell)});
  if (shelterOver(open) > 0.0) return;
  vec3 under = open;
  float over = 0.0;
  for (int i = 0; i < 4 && over < ${f(R.drip.over)}; i++) { // is there an edge a pace off?
    vec2 way = i == 0 ? vec2(1.0, 0.0) : i == 1 ? vec2(-1.0, 0.0) : i == 2 ? vec2(0.0, 1.0) : vec2(0.0, -1.0);
    under = open + vec3(way.x, 0.0, way.y) * ${f(R.drip.cell)};
    over = shelterOver(under);
  }
  if (over < ${f(R.drip.over)}) return;
  for (int i = 0; i < 4; i++) { // up to it
    vec3 mid = 0.5 * (open + under);
    float o = shelterOver(mid);
    if (o > ${f(R.drip.over)}) { under = mid; over = o; }
    else open = mid;
  }
  vec3 edge = under - uShelter.yzw * over;
  float takes = uDripping * (0.6 + 0.8 * fract(own * 31.0)), t = fract(uTime / takes + own * 9.0) * takes;
  float fall = 4.9 * t * t, was = 4.9 * pow(max(t - ${f(1.6 * R.shutter)}, 0.0), 2.0);
  vec3 p = edge - vec3(0.0, fall, 0.0);
  if (p.y < aCell.z) return;
  vec3 eye = uCamPos - p;
  float d = length(eye), thin;
  gl_Position = ribbon(p, edge - vec3(0.0, min(was, fall - 0.02), 0.0), ${f(R.drip.wide)}, position.xy, thin);
  vRain = vec4(rainLight(p, eye / max(d, 0.01)), ${f(R.drip.alpha)} * thin * clearTo(p, d) * smoothstep(0.8, 1.6, d));
}
`;
