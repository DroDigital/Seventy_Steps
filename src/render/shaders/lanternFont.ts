/**
 * The oil in the lantern's font (2026-12-28; docs/LANTERN.md "The body"): a bowl of glass that shows what burns, how much of it is left, and how he moves. Neither the oil nor its
 * face is a mesh: each pixel follows the eye's ray through the bowl, finds where it meets the oil, whose face leans and slops (render/lanternHang.ts), and how far it goes
 * through it. The more oil, the more what lies behind is coloured by it, as in a jar; a full round bowl is a lens, too, and turns what is behind it about. The light in it
 * comes down from the flame past the burner; an oil that shines of itself does so here.
 */
import { LANTERN_FONT as F, LANTERN_GLASS as G } from '../../data/lanternLook';
import { LAMPS_GLOSS_GLSL, LAMPS_GLSL, LANTERN_GLSL, NOISE_GLSL } from './common';
import { BAYER_GLSL } from './displace';
import { LANTERN_ABOUT_GLSL, LANTERN_ABOUT_HEAD, LANTERN_HEAD } from './lanternMetal';
import { LIGHT_KEEP_GLSL } from './lightKeep';
import { TONE_GLSL } from './tone';

const f = (n: number): string => n.toFixed(4);

export const LANTERN_FONT_FRAG = /* glsl */ `
${LANTERN_HEAD}
${LANTERN_GLSL}
${LAMPS_GLSL}
${BAYER_GLSL}
${LAMPS_GLOSS_GLSL}
${TONE_GLSL}
${LIGHT_KEEP_GLSL}
${NOISE_GLSL}
${LANTERN_ABOUT_HEAD}
${LANTERN_ABOUT_GLSL}
uniform mat4 modelMatrix;
uniform float uTime;
uniform vec4 uBowl; // its foot, its head, its radius, how high the oil stands in it (heights in the lantern's own frame)
uniform vec2 uSlop; // the way the oil's face leans: how much it rises toward the lantern's left, and ahead
uniform vec4 uOil; // its colour as light goes through it, and how much it shines of itself
uniform vec2 uMurk; // the powder that glints in it, and how thick it is: a clear spirit shows what is behind it, a thick oil its own light
uniform float uClipY;
uniform vec4 uGone; // what is past this plane is in another land (render/stepThrough.ts)
varying vec3 vAt;
varying vec3 vWorld;
varying vec3 vOwn;
varying float vFog;
flat varying vec3 vEye;

const float WICK = 0.0102; // half as wide as the burner takes it, metres
const float LIES = 0.0062; // how high over the floor it begins to bend

/** Where the eye's ray meets the wick, a flat ribbon of cloth that hangs from the burner down into the oil, bends, and lies over on the floor: how far along the ray (under 0: nowhere) and how it is turned to the light. */
vec3 wickIn(vec3 ray, float way, out float at, out float bright) {
  at = -1.0;
  bright = 1.0;
  vec3 on = vec3(0.0);
  float s = abs(ray.z) > 0.01 ? -vAt.z / ray.z : -1.0;
  vec3 p = vAt + ray * s;
  if (s > 0.0 && s < way && p.y > uBowl.x + LIES) {
    at = s;
    on = p;
    bright = 0.65 + 0.35 * abs(ray.z);
  }
  float lean = ray.y + ray.z;
  s = abs(lean) > 0.01 ? (uBowl.x + LIES - vAt.y - vAt.z) / lean : -1.0;
  p = vAt + ray * s;
  if (s > 0.0 && s < way * 1.001 && (at < 0.0 || s < at) && p.z > 0.0 && p.y > uBowl.x + 0.0007) {
    at = s;
    on = p;
    bright = 1.25;
  }
  s = ray.y < -0.002 ? (uBowl.x + 0.0007 - vAt.y) / ray.y : -1.0;
  p = vAt + ray * s;
  if (s > 0.0 && s < way * 1.001 && (at < 0.0 || s < at) && p.z > LIES - 0.0007 && p.z < LIES + 0.015 + 0.0035 * vnoise(vec2(p.x * 1300.0, 3.0))) { // (its end is frayed)
    at = s;
    on = p;
    bright = 1.45;
  }
  return on;
}

void main() {
  if (vWorld.y < uClipY || dot(vWorld, uGone.xyz) > uGone.w) discard;
  vec3 ray = normalize(vAt - vEye);
  vec3 n = normalize(vOwn);
  float facing = max(-dot(n, ray), 0.0), aslant = 1.0 - facing;
  float pixel = length(fwidth(vAt));

  // The ray's way through the bowl: in here, out by the far wall, the floor or the lid.
  float a = max(dot(ray.xz, ray.xz), 1e-5), b = dot(vAt.xz, ray.xz), c = dot(vAt.xz, vAt.xz) - uBowl.z * uBowl.z;
  float way = (-b + sqrt(max(b * b - a * c, 0.0))) / a;
  float wall = way;
  way = min(way, ray.y < 0.0 ? (uBowl.x - vAt.y) / ray.y : (uBowl.y - vAt.y) / max(ray.y, 1e-5));
  bool floored = ray.y < 0.0 && way < wall;
  way = max(way, 0.0);
  // The oil's face is a plane that leans: over it, under it, or through it.
  vec3 up = normalize(vec3(-uSlop.x, 1.0, -uSlop.y));
  vec3 face = vec3(0.0, uBowl.w, 0.0);
  float s0 = dot(vAt - face, up), s1 = dot(vAt + ray * way - face, up);
  float meets = s0 * s1 < 0.0 ? way * s0 / (s0 - s1) : 0.0;
  float inOil = s0 < 0.0 ? (s1 < 0.0 ? way : meets) : (s1 < 0.0 ? way - meets : 0.0);
  float wets = 1.0 - smoothstep(-pixel * 0.6, pixel * 0.6, s0); // (the wall under the oil's edge)

  // What is seen through it: a round bowl of oil turns it about.
  float off = clamp(dot(vAt.xz, vec2(-ray.z, ray.x)) / (uBowl.z * sqrt(a)), -1.0, 1.0);
  float turn = 2.0 * (asin(off) - asin(off / ${f(F.bend)})) * clamp(inOil / 0.03, 0.0, 1.0);
  vec3 through = vec3(mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * ray.xz, ray.y).xzy;
  vec3 behind = aboutIt(normalize(mat3(modelMatrix) * through), 0.35);
  vec3 tint = clamp(uOil.rgb, 0.02, 0.985);
  float k = inOil / ${f(F.depth)};
  vec3 passes = pow(tint, vec3(k * 1.35)); // (what is seen through so much of it)
  float body = 1.0 - exp(-k * 1.9 * uMurk.y);

  // The light in it: the flame's, come down about the burner through its face, taken by the oil as it sinks and again on its way out to the eye. So it is gold under its face
  // and deep at its foot. And what the land's and the lantern's own light bring in from about it.
  float enters = s0 < 0.0 ? 0.0 : meets, step6 = inOil / 6.0;
  vec3 warmIn = vec3(0.0), selfIn = vec3(0.0);
  float wickAt, bright;
  vec3 onWick = wickIn(ray, way, wickAt, bright);
  float hangs = wickAt > 0.0 ? (1.0 - smoothstep(WICK - pixel, WICK + pixel, abs(onWick.x))) * (1.0 - smoothstep(0.0015, 0.004, pixel)) : 0.0;
  for (int i = 0; i < 6; i++) {
    float far = enters + step6 * (float(i) + 0.5);
    vec3 p = vAt + ray * far;
    float under = max(-dot(p - face, up), 0.0);
    float about = length(p.xz);
    float falls = 0.0016 / (0.0016 + dot(p.xz, p.xz)) * mix(0.35, 1.0, smoothstep(0.006, 0.02, about)); // (the burner stands in its way)
    float net = 1.0 + 0.55 * (vnoise(p.xz * 130.0 + uSlop * 9.0 + vec2(uTime * 0.21, -uTime * 0.17)) - 0.5) * exp(-under / 0.012); // what its face gathers it into
    vec3 comes = pow(tint, vec3((under * ${f(F.sinks)} + (far - enters)) / ${f(F.depth)})) * exp(-under * under / 0.0011);
    vec3 here = comes * falls * net * step6;
    if (hangs > 0.0 && far > wickAt) here *= 1.0 - hangs * 0.86; // (what is behind the cloth)
    warmIn += here;
    selfIn += comes * step6;
  }
  vec3 cold = uAmbient * uHemi.y * 0.8 + uLightColor * uMoonRound * 0.12;
  vec3 near = uLanternColor * 0.10 / (1.0 + uLanternDecay * uHigh * uHigh);
  vec3 self = uOil.rgb * uOil.rgb * 0.35 + uOil.rgb * 0.65;
  float leak = mix(${f(F.leak[0])}, ${f(F.leak[1])}, smoothstep(${f(F.leaks[0])}, ${f(F.leaks[1])}, pixel));
  vec3 coldCol = behind * passes * mix(0.35, 1.0, body) * (1.0 - 0.7 * hangs) + self * cold * body;
  vec3 warmCol = (uFire * leak * warmIn + self * near * 0.03 * body) / 0.03;
  warmCol += uOil.rgb * uOil.a * selfIn / 0.03 * (0.85 + 0.15 * sin(uTime * 1.3)); // an oil that shines of itself
  warmCol *= uMurk.y;
  if (hangs > 0.0) {
    float sinks = max(-dot(onWick - face, up), 0.0), runs = max(uBowl.y - onWick.y, 0.0) + onWick.z, fine = 1.0 - smoothstep(0.0002, 0.0008, pixel);
    vec3 cloth = vec3(0.86, 0.8, 0.66) * (0.72 + 0.28 * vnoise(vec2(onWick.x * 700.0, runs * 420.0)));
    cloth *= 1.0 - fine * 0.3 * (0.5 + 0.5 * sin((runs + abs(onWick.x) * 0.6) * 4600.0)); // (its twill)
    cloth = mix(cloth, vec3(0.42, 0.07, 0.05), (1.0 - smoothstep(0.0004, 0.0008 + pixel * 0.4, abs(abs(onWick.x) - 0.0082))) * 0.75 * (1.0 - smoothstep(0.0006, 0.0016, pixel))); // the weaver's red thread along either edge
    float lit = 0.0016 / (0.0016 + onWick.x * onWick.x) * exp(-runs / 0.034) * bright;
    warmCol += cloth * uFire * leak * 0.4 * lit * pow(tint, vec3((sinks + max(wickAt - enters, 0.0) * step(0.0001, sinks)) / ${f(F.depth)})) * hangs;
  }
  if (floored) { // the brass it stands on, seen through all of it
    vec3 on = vAt + ray * way;
    float from2 = dot(on.xz, on.xz), sinks = max(-dot(on - face, up), 0.0);
    warmCol += vec3(0.5, 0.3, 0.12) * uFire * leak * 0.16 * 0.0012 / (0.0012 + from2) * pow(tint, vec3((sinks * ${f(F.sinks)} + max(way - enters, 0.0)) / ${f(F.depth)})) * (1.0 - hangs) * (0.7 + 0.3 * vnoise(on.xz * 700.0));
  }
  // Its face, looked down on: a dark mirror of the lid, with what comes past the burner lying on it; and the bright line it draws round the glass, near and far.
  if (meets > 0.0) {
    vec3 at = vAt + ray * meets;
    float skim = pow(max(1.0 - abs(dot(ray, up)), 0.0), 3.0);
    float rim = smoothstep(uBowl.z - 0.0022 - pixel, uBowl.z - 0.0004, length(at.xz));
    float glare = 0.0009 / (0.0009 + dot(at.xz, at.xz));
    warmCol += uFire * ${f(F.skin)} * (glare * (0.10 + 0.5 * skim) + rim * (0.35 * self + 0.12)) * (s0 > 0.0 ? 1.0 : 0.4);
    coldCol *= s0 > 0.0 ? 1.0 - 0.5 * skim : 1.0;
  }
  float line = exp(-abs(s0) / (0.0007 + pixel * 0.3));
  warmCol += (self * 0.8 + 0.2) * (uFire * 0.34 + uOil.a * 0.5) * line * (0.5 + 0.5 * facing);
  if (uMurk.x > 0.0 && pixel < 0.003 && inOil > 0.002) { // powder that has not dissolved, turning in it
    vec3 q = (vAt + ray * (enters + inOil * 0.35)) * 420.0 + vec3(sin(uTime * 0.4), uTime * 0.9, cos(uTime * 0.33));
    float fleck = hash12(floor(q.xy) + floor(q.z) * 17.0);
    warmCol += uOil.rgb * uMurk.x * step(0.982, fleck) * (0.4 + 0.6 * sin(uTime * 5.0 + fleck * 900.0)) * 0.9 * (1.0 - smoothstep(0.0012, 0.003, pixel));
  }

  // Its wall: what that mirrors, and the edge the light runs along.
  vec3 wn = normalize(mat3(modelMatrix) * n), eye = normalize(cameraPosition - vWorld), back = reflect(-eye, wn);
  float mirrors = mix(${f(G.mirrors[0])}, ${f(G.mirrors[1])}, aslant * aslant * aslant * aslant);
  vec3 streak;
  lampShades(vWorld, wn);
  lampLightGloss(vWorld, wn, wn, wn, 1.0, eye, 200.0, streak);
  float moon = pow(max(dot(back, uLightDir), 0.0), 160.0) + 0.15 * pow(max(dot(back, uLightDir), 0.0), 18.0);
  coldCol += aboutIt(back, 0.15) * mirrors * 1.6 + uLightColor * uMoonRound * moon * ${f(G.moon)};
  float dims = 1.0 - 0.78 * smoothstep(0.25, 0.9, aslant); // (aslant, less of what is in it finds its way out through the glass, but for the thread of light along its very edge)
  coldCol *= dims;
  warmCol = warmCol * dims + streak * ${f(G.moon)} + self * uFire * 0.22 * smoothstep(0.82, 0.99, aslant) * wets;

  float solid = mix(0.14, 0.97, clamp(body * 1.1, 0.0, 1.0)); // (the empty glass over it is clear)
  solid = max(solid, 0.5 * aslant * aslant);
  vec3 col = keepWhole(coldCol * mix(0.4, 1.0, solid), warmCol, 1.0);
  gl_FragColor = vec4(mix(col, uFogColor * solid, vFog * uFogAmount), solid);
}
`;
