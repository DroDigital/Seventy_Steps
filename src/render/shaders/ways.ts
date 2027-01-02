/**
 * The ways of what grows where no common wind has it (2027-01-02; data/plantWays.ts; docs/FLORA.md, "What grows where nothing should"), in the plants' shader (shaders/planted.ts) and in the one their shadows
 * are thrown with. One program for all of them, and for the realms that have none: which it is, is told (render/planting/ways.ts). What a form gives its points in the channels of the wind means, here:
 * the flutter is how much of a hair a point is (1), how much of a hollow stem's face (3), how much of a stretched skin (5); a bough's own phase is a globe's place along its string, 0 to 1 (4); the plant's
 * phase is the way it was set down (6).
 */

import { PLANT_WAYS, WAY } from '../../data/plantWays';

const f = (x: number): string => x.toFixed(4);
const { rising, stilled, breathed, counted, danced, turning } = WAY;
const is = (way: keyof typeof PLANT_WAYS): string => `wayIs(${f(PLANT_WAYS[way])})`;

/** Before the wind's own (shaders/wind.ts), whose clock stands still where the way has it so. */
export const WAYS_HEAD = /* glsl */ `
uniform vec4 uWay; // which way it has (0: the wind's), what is left it of the wind, its own clock, and to which side it is bent (-1..1)
uniform vec4 uWayAt; // the middle of its land (x, z)
uniform vec4 uWayWho; // two places that go after the investigator, one sooner and one later (x, z, x, z)
bool wayIs(float way) { return abs(uWay.x - way) < 0.5; }
#define WIND_TIME (${is('stilled')} ? uWay.z : uTime)
`;

/** After it: \`aRoot\` and \`aWind\` are there. */
export const WAYS_GLSL = /* glsl */ `
// A step of the dance at q of its beat: gathered a little the other way before it, taken, and let go (planting/ways.ts stepOf, term for term).
float wayStep(float q) {
  float g = clamp((q - 0.7) / 0.3, 0.0, 1.0);
  float taken = 1.0 - exp(-q * ${f(danced.step[0])});
  return taken * taken * exp(-q * ${f(danced.step[1])}) * ${f(danced.step[2])} * (1.0 - g * g) - ${f(danced.gather)} * sin(3.14159265 * g) * g;
}
// What is left of the wind, and how far it has a point.
vec3 plantWind(vec3 p, float sway, vec4 w, vec3 n, out float gust) {
  if (uWay.x < 0.5) return windMove(p, sway, w, n, uWind, gust);
  bool still = ${is('stilled')};
  float fine = ${is('breathed')} || ${is('danced')} ? 0.0 : w.z;
  vec3 off = windMove(p, sway, vec4(w.xy, fine, w.w), n, still ? ${f(stilled.wind)} : uWind * uWay.y, gust);
  if (still) off.xz *= uWay.w;
  return off;
}
// What turns after one, turned about its foot, and bowed.
void wayTurn(inout vec3 at, inout vec3 n, vec3 root, float tall) {
  float much = smoothstep(${f(turning.tall[0])}, ${f(turning.tall[1])}, tall);
  if (!${is('turning')} || much <= 0.0) return;
  float own = aWind.x * 6.2831853;
  float head = smoothstep(${f(turning.neck[0])}, ${f(turning.neck[1])}, (at.y - root.y) / tall);
  float late = fract(aWind.x * 5.31) * ${f(1 - turning.foot)};
  vec2 to = mix(uWayWho.xy, uWayWho.zw, late) - root.xz;
  vec2 on = mix(uWayWho.xy, uWayWho.zw, late + (1.0 - head) * ${f(turning.foot)}) - root.xz; // (the head first, and the foot after it)
  float r = length(to);
  to /= max(r, 0.5);
  float pause = fract(uTime * ${f(turning.aside[0])} + aWind.x * 7.9);
  float aside = smoothstep(0.0, 0.05, pause) * (1.0 - smoothstep(${f(turning.aside[1])}, ${f(turning.aside[1] + 0.05)}, pause)) * (fract(aWind.x * 23.1) < 0.5 ? -1.0 : 1.0); // (and now and then one turns its head to the next, and back)
  float d = atan(on.x, on.y) - own + (fract(aWind.x * 17.7) - 0.5) * 2.0 * ${f(turning.miss)} + aside * head * ${f(turning.aside[2])};
  float c = cos(d), s = sin(d);
  vec2 v = at.xz - root.xz;
  at.xz = root.xz + vec2(v.x * c + v.y * s, v.y * c - v.x * s);
  n = vec3(n.x * c + n.z * s, n.y, n.z * c - n.x * s);
  float h = max(at.y - root.y, 0.0) / tall;
  float bow = ${f(turning.bow)} * much * (1.0 - smoothstep(${f(turning.near[1])}, ${f(turning.near[0])}, r)) * smoothstep(0.4, 1.2, r);
  at.xz += to * h * h * bow * tall;
  at.y -= h * h * h * bow * bow * tall * 0.9;
}
// What else its way has a point do.
vec3 wayMove(vec3 at, vec3 root, float sway, vec4 w, vec3 n) {
  vec3 off = vec3(0.0);
  if (uWay.x < 0.5) return off;
  float up = max(at.y - root.y, 0.0);
  float own = w.x * 6.2831853;
  if (${is('rising')}) {
    off.xz = w.z * ${f(rising.side)} * vec2(sin(up * ${f(rising.k[0])} - uTime * ${f(rising.pace[0])} + own + w.w * 6.2832), cos(up * ${f(rising.k[1])} - uTime * ${f(rising.pace[1])} + own * 1.7 + w.w * 9.0));
    off.y = (w.z * ${f(rising.up)} + sway * ${f(rising.lift)}) * (0.5 + 0.5 * sin(uTime * ${f(rising.slow)} + own));
  } else if (${is('breathed')}) {
    float b = 0.5 + 0.5 * sin(uTime * ${f(breathed.pace)} - dot(root.xz, vec2(${f(breathed.over[0])}, ${f(breathed.over[1])})) - up * ${f(breathed.up)} + own * 0.12);
    b = pow(b, ${f(breathed.sharp)});
    off = n * w.z * ${f(breathed.swell)} * b;
    off.y += sway * ${f(breathed.tall)} * b;
  } else if (${is('counted')}) {
    off.xz = sway * vec2(sin(uTime * ${f(counted.pace[0])} + own + w.w * ${f(counted.k[0])}), cos(uTime * ${f(counted.pace[1])} + own * 1.3 + w.w * ${f(counted.k[1])})); // (by its place in the string and not by its height: a globe goes as one, and stays round)
    off.y = w.y * ${f(counted.bob)} * sin(uTime * 0.8 + w.w * 6.2832 + own);
  } else if (${is('danced')}) {
    vec2 from = root.xz - uWayAt.xy;
    float r = length(from);
    vec2 aside = vec2(-from.y, from.x) / max(r, 0.1);
    float s = uWay.z - r / ${f(danced.apart)} - 0.09 * fract(w.x * 7.3) + (fract(w.x * 11.9) < ${f(danced.lost)} ? 0.5 : 0.0);
    float q = fract(s);
    float foot = mod(floor(s), 2.0) * 2.0 - 1.0;
    float hit = wayStep(q);
    off.xz = sway * (from / max(r, 0.1) * hit * ${f(danced.out)} + aside * foot * (hit * ${f(danced.side)} + ${f(danced.swing)} * sin(3.14159265 * q)));
    off.y = -up * ${f(danced.sink)} * hit - w.z * ${f(danced.skin)} * exp(-q * 6.0) * sin(q * 31.415927);
  }
  return off;
}
// How pale a plant is now, of its own colour: a breath over the beds is seen from afar, where how far a stem swells is not.
float wayPale(vec4 w, vec3 root) {
  if (!(${is('breathed')})) return 1.0;
  float b = 0.5 + 0.5 * sin(uTime * ${f(breathed.pace)} - dot(root.xz, vec2(${f(breathed.over[0])}, ${f(breathed.over[1])})) - ${f(breathed.up)} + w.x * 0.75);
  return mix(${f(breathed.pale[0])}, ${f(breathed.pale[1])}, pow(b, ${f(breathed.sharp)}));
}
// How much of its light a point of it has now.
float wayLight(vec4 w, vec3 root) {
  if (${is('counted')}) {
    float d = (fract(uTime * ${f(counted.count)} + fract(w.x * 3.7)) * ${f(counted.rest)} - w.w) * ${f(counted.narrow)};
    return ${f(counted.dim)} + exp(-d * d);
  }
  if (${is('danced')}) {
    float q = fract(uWay.z - distance(root.xz, uWayAt.xy) / ${f(danced.apart)});
    return 0.35 + 0.9 * max(wayStep(q), 0.0);
  }
  return 1.0;
}
`;
