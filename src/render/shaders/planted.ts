/**
 * The planted realms' growth in the world's shader (2027-01-01; docs/FLORA.md, "Planting a realm"; render/planting/field.ts makes what wears it): a part of SWAY and FOLIAGE that knows each plant's foot and
 * height, so that it moves a plant as one. It goes down about a fight and where it would hide the investigator from the lens; it parts for a body, lies in the lane one has gone, bows to a blast and to the
 * wind; the nearer drawing of it dissolves into the farther by the picture's own ordered dither, a plant at a time; and a blossom's heart shines a little of itself, a slow wave of it over the land.
 */

import { BODY_PUSH } from '../../data/groundSkin';
import { PLANTED } from '../../data/plantings';
import { PLANT_WAYS, WAY } from '../../data/plantWays';
import { TINT } from '../planting/stamp';
import { BLAST_BEND_GLSL } from './blast';
import { WAYS_GLSL } from './ways';

const f = (x: number): string => x.toFixed(4);

/** How many places it may be laid low about at once. */
export const CLEARINGS = 8;

/** What a plant's place is worked out with: for the eye's material and for the moon's (render/planting/material.ts). `aSway`, uWind and the wind's own are there already. */
export const PLANTED_PLACE = /* glsl */ `
attribute vec4 aRoot; // the plant's foot, in its mesh's own units, and how tall it stands (millimetres; below nothing: that tall, and stiff)
uniform vec4 uPlantClear[${CLEARINGS}]; // where it is laid low: x, z, how far about, and to what height (as high as it may grow: not at all)
uniform vec4 uPlantLens[2]; // from the lens to the investigator: where he stands (x, z), and where the lens does; and to the one who goes with him
uniform vec4 uPlantBand; // this drawing's near edge and how wide its dissolving is, its far edge and how wide that is (metres from uPlantFocus)
uniform vec3 uPlantFocus; // the middle of what is drawn (x, z); and how much of it there is at all (0..1)
// How high a plant may stand at p, and the way it is laid.
float plantCap(vec2 p, out vec2 way) {
  float cap = 20.0;
  way = vec2(0.0);
  for (int i = 0; i < ${CLEARINGS}; i++) {
    vec4 c = uPlantClear[i];
    if (c.z <= 0.0) continue;
    vec2 d = p - c.xy;
    float r = length(d);
    float here = c.w + 0.5 * max(0.0, r - c.z);
    if (here < cap) {
      cap = here;
      way = d / max(r, 0.2);
    }
  }
  for (int i = 0; i < 2; i++) { // what stands between the lens and him
    vec2 from = uPlantLens[i].zw;
    vec2 to = uPlantLens[i].xy - from;
    float len = length(to);
    if (len <= 0.5) continue;
    vec2 dir = to / len;
    vec2 d = p - from;
    float along = dot(d, dir);
    float off = dot(d, vec2(-dir.y, dir.x));
    if (along > -0.6 && along < len + 0.5) {
      float here = mix(${f(PLANTED.lens.tall)}, 5.0, smoothstep(${f(PLANTED.lens.half)}, ${f(PLANTED.lens.half + PLANTED.lens.soft)}, abs(off))) + 6.0 * smoothstep(len - 0.5, len + 0.5, along);
      if (here < cap) {
        cap = here;
        way = vec2(-dir.y, dir.x) * (off < 0.0 ? -1.0 : 1.0) * 0.7;
      }
    }
  }
  return cap;
}
// A point of a plant that may stand no higher than a share of itself: what bends is laid, the way it is laid; what is stiff is there as a small one of its kind (pressed, a hood would be a lid on the ground).
vec3 plantLow(vec3 at, vec3 root, vec2 way, float stand) {
  if (aRoot.w < 0.0) return root + (at - root) * stand;
  float h = at.y - root.y;
  return vec3(root.xz + (at.xz - root.xz) * mix(1.1, 1.0, stand) + way * max(h, 0.0) * sqrt(1.0 - stand * stand) * 0.5, root.y + h * stand).xzy;
}
// How much of this drawing is there, for a plant at p with a chance of its own: below x it is not, and from y on.
vec2 plantKept(vec2 p, float own) {
  float d = distance(p, uPlantFocus.xy);
  float a = clamp((d - uPlantBand.x - own * uPlantBand.y) / 1.5, 0.0, 1.0);
  float b = clamp((d - uPlantBand.z - own * uPlantBand.w) / 1.5, 0.0, 1.0);
  return vec2(1.0 - a, 1.0 - b) * vec2(1.0, uPlantFocus.z);
}
${WAYS_GLSL}`;

/** The eye's: after \`swayed\`. It tells whether the plant is there at all, and leaves the point where it stands now. */
export const PLANTED_VERT = /* glsl */ `
${PLANTED_PLACE}
const float PLANT_TINT = ${f(1 / TINT)};
attribute float aHeart;
varying vec2 vKept;
varying float vHeart;
bool plantedAt(inout vec3 at, vec3 facing, out float gust) {
  gust = 0.0;
  vec3 root = (modelMatrix * vec4(aRoot.xyz, 1.0)).xyz;
  float tall = abs(aRoot.w) * 0.001;
  vKept = plantKept(root.xz, aWind.x);
  if (vKept.y <= 0.0 || vKept.x >= 1.0) return false;
  vec2 way;
  float cap = plantCap(root.xz, way);
  float stand = clamp(cap / max(tall, 0.01), 0.03, 1.0);
  at = plantLow(at, root, way, stand); // no higher than it may be
  float up = max(at.y - root.y, 0.0);
  float sway = aSway * stand;
  vec4 wp = vec4(at, 1.0);
  vec4 own = vec4(aWind.x, aWind.y * stand, aWind.zw);
  vec3 swung = plantWind(wp.xyz, sway, own, facing, gust);
  wp.xyz += swung + wayMove(wp.xyz, root, sway, own, facing) * stand;
  // A body going through it, and the lane one has gone by: a great stem leans from it, a leaf gives way.
  float soft = (1.0 - 0.6 * smoothstep(1.3, 2.6, tall)) * step(0.02, tall); // (what climbs is fast to its wall, and says so by standing a centimetre tall: render/planting/stamp.ts, its firm ones)
  vec2 away = vec2(0.0);
  float bent = 0.0;
  for (int i = 0; i < ${BODY_PUSH.slots}; i++) {
    vec4 b = uBodies[i];
    vec2 d = wp.xz - b.xz;
    float r = length(d);
    float k = (1.0 - smoothstep(b.w * 0.5, b.w * 2.4 + 0.01, r)) * (1.0 - smoothstep(1.0, 2.0, wp.y - b.y));
    away += d / max(r, 0.05) * k;
    bent = max(bent, k);
  }
  wp.xz += away * min(up * 0.8, 0.6) * soft;
  float laid = laidAt(wp.xyz) * soft;
  if (laid > 0.02) {
    vec2 tu = root.xz * uTrampleBox.z / 64.0;
    vec2 grad = vec2(textureLod(uTrample, tu + vec2(1.0 / 64.0, 0.0), 0.0).r - textureLod(uTrample, tu - vec2(1.0 / 64.0, 0.0), 0.0).r, textureLod(uTrample, tu + vec2(0.0, 1.0 / 64.0), 0.0).r - textureLod(uTrample, tu - vec2(0.0, 1.0 / 64.0), 0.0).r);
    float a = aWind.x * 6.2832;
    wp.xz += normalize(-grad * 5.0 + 0.45 * vec2(cos(a), sin(a)) + 1e-4) * min(up, 0.9) * 0.8 * laid; // (away from the lane's middle, and where it has none, each its own way)
  }
  wp.y -= up * min(0.45 * bent * soft + 0.72 * laid, 0.85);
${BLAST_BEND_GLSL}
  at = wp.xyz;
  // Right before the lens it thins away, a leaf at a time, each by its own chance: whole or not there, and never a sieve of itself (2027-01-02).
  float near = (distance(cameraPosition, at) - 0.5) / 1.1;
  vKept.y = min(vKept.y, clamp((near - 0.85 * fract(aWind.w * 7.3 + aWind.x)) * 7.0 + 0.5, 0.0, 1.0) * step(0.001, near));
  vHeart = aHeart * wayLight(aWind, root);
  return true;
}
`;

export const PLANTED_FRAG = /* glsl */ `
varying vec2 vKept;
varying float vHeart;
uniform vec4 uPlantLamp; // what it takes of a lamp: of its hue where it has a colour of its own, and where it is pale; of its brightness; and how silvered its leaves are, which then give the flame back in its own colour and not in theirs
uniform vec4 uWay;
bool wayIs(float way) { return abs(uWay.x - way) < 0.5; }
// A leaf's edge, as sharp as a picture's own points allow; and a plant that gives way to its other drawing. Nought: not here.
float plantCover(float a) {
  float d = bayerAt(gl_FragCoord.xy);
  if (d < vKept.x || d >= vKept.y) return 0.0;
  return clamp((a - 0.5) / max(fwidth(a), 0.02) + 0.5, 0.0, 1.0);
}
// A lamp's light on a plant: all of its brightness, and of its hue the more the paler that is which it falls on. (A silvered blue leaf would be a green one in lantern light, and a rose a coral.)
vec3 lampOnLeaf(vec3 lamp, vec3 own) {
  float high = max(max(own.r, own.g), own.b);
  float pale = 1.0 - smoothstep(0.1, 0.28, (high - min(min(own.r, own.g), own.b)) / max(high, 0.001));
  vec3 gives = mix(vec3(1.0), min(vec3(dot(own, vec3(0.2126, 0.7152, 0.0722))) / max(own, vec3(0.02)), vec3(3.0)), uPlantLamp.w);
  return mix(vec3(dot(lamp, vec3(0.2126, 0.7152, 0.0722))), lamp, mix(uPlantLamp.x, uPlantLamp.y, pale)) * uPlantLamp.z * gives;
}
// The light in a blossom's heart: faint, and now and then a slow wave of it over the land.
float heartLight(vec3 at) {
  if (wayIs(${f(PLANT_WAYS.counted)}) || wayIs(${f(PLANT_WAYS.danced)})) return vHeart; // (told already, a globe and a beat at a time: shaders/ways.ts)
  float w = sin(dot(at.xz, vec2(0.061, 0.043)) - uTime * 0.34 + 1.7 * sin(dot(at.xz, vec2(-0.019, 0.027)) + uTime * 0.05));
  return vHeart * (0.16 + 0.34 * pow(max(w, 0.0), 6.0));
}
// What it falls on: the blossom's own colour; and where it goes from globe to globe the film on each, bright, and a little of the glass.
vec3 heartOn(vec3 own) {
  return wayIs(${f(PLANT_WAYS.counted)}) ? own * ${f(WAY.counted.film)} + vec3(${WAY.counted.glass.map(f).join(', ')}) : own;
}
`;
