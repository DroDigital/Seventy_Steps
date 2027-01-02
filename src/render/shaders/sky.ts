/**
 * The night sky (playtest round 4): drawn first, behind everything, on a sphere about the camera.
 * Round 32: the realm's own colours (data/looks.ts): its horizon, which the land's far edge melts
 * into, rising to its zenith, a moonlit glow along the horizon, strongest on the moon's side (so far
 * roofs, trees and hills stand against it as silhouettes), stars that twinkle, slow cloud, and the
 * moon itself with its maria and halo. Round 34: the Milky Way, the aurora over the cold realms, and now and then a falling
 * star. The post pass grades and dithers it like everything else. Round 73: the Outer Dark's dimensions hang their own things in it (skyCosmos.ts).
 * Round 80: it answers the weather and the hours (render/atm/sky.ts): a cloud ceiling that closes in rain and storm (`uOver`) and a bank over the moon on a clear night (`uVeil`) with the thin cloud's ring,
 * a cloud belly lit by the lightning in its structure; an afterglow, a false dawn and stars that wheel (`uHour`, `uTurn`); heat lightning on a far horizon (`uHeat`); the moon swollen and soured by a failing mind,
 * and the Alignment, the stars fallen into the Elder Sign (`uOmen`; shaders/skyOmen.ts).
 * 2026-11-25: a failing mind's stars spin (`uCrawl`, summed on the CPU at the pace fx.ts `spinOf` sets: still in a sound mind, wild at the last),
 * and a fast one is drawn with a streak behind it (`uTrail`, `stars`). 2026-11-29: they turn about the pole the night wheels on, not the zenith, the ones gone wrong
 * are the anomaly colours and streak into them, and the great stars kindle among them (shaders/skyWrong.ts).
 * 2026-12-31 (asked: "review every regions overall sky design in depth and improve or change it dramatically in every way"; docs/SKIES.md): each realm's sky has a form of its own
 * (data/skies.ts, render/skyForms.ts): the moon with its face and its age and what ice makes of its light (skyMoon.ts), the Milky Way as it is (skyGalaxy.ts), cloud by its kinds
 * (skyDecks.ts, skyHeaps.ts), the aurora's rays (skyCurtains.ts), and the skies that are no earth's (skyWorlds.ts, skyCosmos.ts). The true stars are points drawn
 * over this (render/starField.ts); what is here of stars is the dust between them, and those a failing mind sees.
 */

import { MOON_FACE, MOON_GLOW } from '../../data/moonlight';
import { HDR } from '../../data/fxTuning';
import { WRONG_STARS } from '../../data/skyAir';
import { COSMOS_GLSL } from './skyCosmos';
import { SKY_CURTAINS_GLSL } from './skyCurtains';
import { FACE_AT_GLSL, FACE_GLSL } from './skyFace';
import { SKY_GALAXY_GLSL } from './skyGalaxy';
import { SKY_MOON_GLSL } from './skyMoon';
import { OMEN_GLSL } from './skyOmen';
import { SKY_PARTS_GLSL } from './skyParts';
import { WRONG_AXIS, WRONG_GLSL } from './skyWrong';

const F = (n: number): string => n.toFixed(2);

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); // (no lens is nearer to one side of it: in the water's mirror too it stands where the stars and the far land do)
}
`;

export const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
uniform vec3 uFogColor; // what the land fades into: below the horizon, and under a roof
uniform float uStars; // density
uniform float uOpen; // 0 under a roof or in a dungeon: the fog's colour alone
uniform float uWrong; // 0..1: a failing mind's stars, which crowd, flicker and take the wrong colour
uniform float uCrawl; // radians they have spun about their axis (shaders/skyWrong.ts): summed on the CPU at the pace the mind sets (sky.ts, fx.ts spinOf), so a change in it changes the pace, never the place
uniform float uTrail; // radians of that spin a fast star's streak shows behind it (0: none; at most WRONG_STARS.streak)
uniform float uFlicker; // the phase their flicker has quickened by, summed the same way
uniform float uAurora; // the aurora's strength
uniform float uMeteors; // the share of turns (eleven seconds each) that have a falling star
uniform float uTurn; // radians the stars have wheeled about the pole
uniform vec4 uHeat; // heat lightning: the bearing, how bright, how wide a sector, and 0 (heatLightning.ts)
uniform float uShaft; // a shaft of light that stands up out of the lit side

${SKY_PARTS_GLSL}
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(vec3(i, 1.0));
  float b = hash(vec3(i + vec2(1.0, 0.0), 1.0));
  float c = hash(vec3(i + vec2(0.0, 1.0), 1.0));
  float d = hash(vec3(i + vec2(1.0, 1.0), 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
  float s = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 17.0;
    a *= 0.5;
  }
  return s;
}

// A falling star: a bright head and a tail across the upper sky, once in a while (a turn of eleven seconds, a share of them).
float meteor(vec3 d, float t) {
  float id = floor(t / 11.0);
  float k = (t - id * 11.0) / 0.9; // 0..1 over the streak
  if (k > 1.0 || hash(vec3(id, 7.0, 3.0)) > 0.5 * uMeteors) return 0.0;
  vec3 s = normalize(vec3(hash(vec3(id, 1.0, 2.0)) * 2.0 - 1.0, 0.5 + 0.4 * hash(vec3(id, 2.0, 5.0)), hash(vec3(id, 3.0, 1.0)) * 2.0 - 1.0));
  vec3 v = normalize(vec3(hash(vec3(id, 4.0, 2.0)) - 0.5, -0.3, hash(vec3(id, 5.0, 4.0)) - 0.5));
  vec3 head = normalize(s + v * (0.4 * k));
  vec3 tail = normalize(s + v * (0.4 * max(k - 0.4, 0.0)));
  vec3 e = head - tail;
  float u = clamp(dot(d - tail, e) / max(dot(e, e), 1e-6), 0.0, 1.0);
  float line = 1.0 - smoothstep(0.0008, 0.0035, length(d - (tail + e * u)));
  return line * mix(0.2, 1.0, u) * sin(3.14159 * k);
}

${SKY_MOON_GLSL}
${SKY_GALAXY_GLSL}
${SKY_CURTAINS_GLSL}
${COSMOS_GLSL}
${OMEN_GLSL}
${FACE_AT_GLSL}
${FACE_GLSL}
${WRONG_GLSL}

#define STREAK_TAPS 24
// The stars where the mind's spin (uCrawl) and the hours (uTurn) have carried them, both about the pole: a star is a lit cell of their own frame.
// A fast one is drawn with a streak behind it: the places it passed in the last of its motion (uTrail), tapped under a star's width apart
// and fading from the head. .x the light (0: none), .yzw the cell; tail: how far back along its streak the pixel lies (0: the head).
vec4 stars(vec3 d, out float tail) {
  vec3 k = vec3(${WRONG_AXIS.map((x) => x.toFixed(4)).join(', ')});
  float taps = 1.0;
  float back = 0.0;
  if (uTrail > 0.0) {
    float kd = dot(k, d);
    taps = min(1.0 + ceil(uTrail * sqrt(max(1.0 - kd * kd, 0.0)) * 230.0 / 0.7), float(STREAK_TAPS)); // a star travels uTrail x its circle's radius
    back = uTrail / max(taps - 1.0, 1.0);
  }
  vec3 v = about(k, uTurn - uCrawl) * d * 230.0; // the head: where the wheel and the spin have carried them
  mat3 stepBack = about(k, back);
  float thr = 1.0 - 0.006 * uStars * (1.0 + 2.2 * uWrong); // and they crowd in
  vec4 best = vec4(0.0);
  tail = 0.0;
  for (int i = 0; i < STREAK_TAPS; i++) {
    if (float(i) >= taps) break;
    vec3 cell = floor(v);
    if (hash(cell) >= thr) {
      float along = float(i) / max(taps - 1.0, 1.0);
      float mag = hash(cell + 3.1);
      float lit = mix(0.05 + 0.36 * mag * mag * mag, 0.35 + 0.65 * mag, uWrong) * (1.0 - 0.75 * along); // many faint and few bright, till the mind fails
      if (lit > best.x) {
        best = vec4(lit, cell);
        tail = along;
      }
    }
    v = stepBack * v; // a step back along the spin: where they were
  }
  return best;
}

void main() {
  vec3 d = normalize(vDir);
  skyPx = clamp(max(length(dFdx(d)), length(dFdy(d))), 0.0004, 0.006);
  if (uOpen <= 0.001 || d.y <= -0.09) {
    gl_FragColor = vec4(uFogColor, 1.0);
    return;
  }
  float level = d.y; // how high the pixel itself looks
  vec3 looked = d;
  vec2 cut;
  float pane;
  d = trueWay(d, cut, pane);
  float h = d.y;
  vec3 m = normalize(uMoonDir);
  float rise = max(h, 0.0);
  float az = atan(d.x, d.z);
  float a = acos(clamp(dot(d, m), -1.0, 1.0));
  vec3 mc = uMoonColor * mix(vec3(1.0), vec3(0.78, 0.6, 1.3), uMoonSour); // a failing mind's moon has gone sour
  vec3 tone = skyTone(d); // the gradient and the moon's quarter shining low on it (shaders/skyTone.ts: the far silhouettes melt into the same light)
  vec3 hours = skyHours(d); // the hour's own light low on the sky
  vec3 col = tone + hours;
  if (uNebula > 0.001) col += nebula(d, uTime) * uNebula * smoothstep(-0.02, 0.3, h) * (1.0 - 0.3 * smoothstep(0.5, 1.0, h)); // gas behind the stars (the Outer Dark)

  float lift = smoothstep(0.0, 0.18, h); // cloud and stars thin out toward the horizon
  float ov = clamp(uOver * 1.7 - 0.7 * smoothstep(0.0, 0.9, rise), 0.0, 1.0);
  vec4 weather = skyWeather(d, m, a, hours);
  vec4 own = skyCover(d, m, tone + hours * 0.7, mc, a) * (1.0 - 0.9 * ov);
  vec4 face = uFaceIn > 0.001 ? faceLight(looked) * uFaceIn : vec4(0.0); // (shaders/skyFace.ts) it looks through a broken sky, and is not broken
  float thinned = 1.0 - 0.8 * min(face.w, 1.0);
  weather *= thinned;
  own *= thinned;
  // Cloud transmittance is applied once, after all the celestial layers.
  float cloud = 1.0 - (1.0 - weather.a) * (1.0 - own.a);

  vec3 fig = vec3(0.0); // the Alignment: the stars fallen into a figure, which does not spin
  if (uOmen > 0.001 && dot(d, normalize(uOmenAt)) > 0.88) fig = omenLight(d);
  float seen = cloud < 0.995 ? lift * (1.0 - ov) : 0.0; // (a storm's ceiling has thin places: no star comes through them, nor what shines among the stars)
  float tail = 0.0;
  vec4 st = seen > 0.0 ? stars(d, tail) : vec4(0.0); // spun about the sky, and not where they were
  vec3 cell = st.yzw;
  float s = hash(cell);
  float hush = (1.0 - 0.85 * fig.z * uOmen) * (1.0 - 0.9 * min(1.0, face.z * 1.6));
  float deep = 0.4 + 0.25 * uWrong; // a failing mind's stars gutter out between their flickers, each at one to three times the quickening
  float twinkle = max(0.0, 1.0 - deep + deep * sin(uTime * (1.3 + 2.5 * hash(cell + 7.7)) + uFlicker * floor(1.0 + 3.0 * hash(cell + 5.3)) + s * 60.0));
  float gone = step(1.0 - ${F(WRONG_STARS.tinted)} * uWrong, hash(cell + 9.3)); // more of them are the wrong colours the further the mind has sunk...
  vec3 plain = mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.86, 0.7), hash(cell + 4.9));
  vec3 starColor = mix(plain, wrongHue(hash(cell + 2.3), ${F(WRONG_STARS.pale)} * (1.0 - tail)), gone); // ...pale at the head, the colour itself down the streak
  col += starColor * st.x * (1.0 + ${F(WRONG_STARS.glow)} * gone) * hush * twinkle * seen;
  if (seen > 0.0 && uWrong > 0.001 && uStars > 0.001) col += greatStars(d, uCrawl - uTurn) * hush * seen; // and the great stars kindle among them (shaders/skyWrong.ts): none in a realm with no stars
  col += vec3(0.86, 0.86, 0.9) * (fig.x * 0.95 + fig.y * 0.4) * uOmen * smoothstep(0.0, 0.1, h) * (1.0 - ov);

  col += (vec3(0.74, 0.84, 0.78) * face.x * 0.72 + mix(uHorizon, uZenith, 0.3) * face.y * 0.8) * lift * (1.0 - ov);

  float clear = lift * smoothstep(0.0, 0.2, h) * (1.0 - ov);
  float washed = 1.0 - 0.8 * exp(-a * 2.5) * step(0.001, uMoon); // the moon washes out what is faint near itself
  if (uGalaxy.a > 0.001 && seen > 0.0) col += milkyRoad(d) * clear * washed;
  if (uZodiac.y > 0.001) col += zodiacal(d) * (1.0 - ov);
  if (uNebulae > 0.001) col += nebulae(d) * uNebulae * clear;
  if (uAurora > 0.001 && seen > 0.0) col += curtains(d, uTime) * uAurora * (1.0 - ov);
  if (uBeams > 0.001) col += beams(d, uTime) * uBeams;
  if (uInfall > 0.001) col += infall(d, uTime) * uInfall;
  col += vec3(1.0, 0.97, 0.9) * meteor(d, uTime) * 0.95 * clear;
  if (uWorldA.x > 0.001) col = mix(col, vaulted(d, col, uTime), uWorldA.x);
  if (uWorldA.y > 0.001) col = mix(col, neighbour(d, col, uTime), uWorldA.y);
  if (uStaff > 0.001) col = mix(col, staff(d, uTime, col), uStaff);
  if (uOrbs > 0.001) col = mix(col, orbs(d, uTime, col), uOrbs);
  if (uHole > 0.001) col = mix(col, hole(d, uTime, col), uHole);
  float onDisc = 0.0; // whether her own face is looked at
  if (uMoon > 0.0) {
    float mr = uMoon * (1.0 + uMoonSwell); // a failing mind's moon is swollen
    vec3 t1 = normalize(cross(m, vec3(0.0, 1.0, 0.0)));
    vec3 t2 = cross(t1, m);
    vec2 mp = vec2(dot(d, t1), dot(d, t2)) / mr;
    float disc = 1.0 - smoothstep(mr * 0.955, mr, a);
    float off = max(a - mr, 0.0);
    float bright = max(max(mc.r, mc.g), max(mc.b, 0.001));
    float pales = min(1.0, ${F(MOON_FACE.lamp)} / bright); // as the sky greys it lights the air about it no more than in the deep of the night
    float held = min(1.0, mix(${F(MOON_FACE.small)}, ${F(MOON_FACE.great)}, smoothstep(${F(MOON_FACE.from[0])}, ${F(MOON_FACE.from[1])}, uMoon)) / (${F(HDR.emit.moon)} * bright)); // and its face is never burnt out
    float lit = (0.55 + 0.45 * cos(uMoonLook.y)) * pales; // less of it lit, less of its light
    col += moonAir(d, m, a, mr, mp, mc) * (1.0 - ov) * (1.0 - disc);
    vec3 glow = mc * lit * (${F(MOON_GLOW.close[0])} * exp(-off * ${F(MOON_GLOW.close[1])}) * (1.0 - ov) + ${F(MOON_GLOW.wide[0])} * exp(-off * ${F(MOON_GLOW.wide[1])}) * (1.0 - 0.8 * ov)); // the halo; and its light in the air all about it, which roofs and boughs stand black against (2026-12-31)
    if (disc > 0.0) { // (not through a storm's ceiling, however thin it is there; 2026-12-12: brighter than white, so it blooms as the brightest thing in the sky: the picture's highs run over)
      vec3 face = moonDisc(mp, mc) * ${F(HDR.emit.moon)} * held;
      float unlit = 1.0 - smoothstep(0.0, ${F(MOON_GLOW.limb[1])}, dot(face, vec3(0.2126, 0.7152, 0.0722)));
      onDisc = disc * (1.0 - ov);
      col = mix(col, face + tone + glow * ${F(MOON_GLOW.limb[0])} * unlit, onDisc); // (2027-01-02: the air before its dark side is as bright as the air beside it, or nearly: without that it was a hole in the sky)
    }
    col += glow * (1.0 - disc * (1.0 - ov));
    float ring = (a - 0.38) / 0.03;
    col += uMoonColor * 0.2 * exp(-ring * ring) * 4.0 * uVeil * (1.0 - uVeil); // the thin cloud's ring about it, at twenty-two degrees
  }
  if (uWorldA.w > 0.001 && uMoon > 0.0) for (int i = 0; i < 2; i++) { // the moons that the miasma makes of it: pressed out of round, each split where a cut goes through
    vec3 f = falseMoon(i, m);
    if (dot(d, f) < 0.8) continue;
    vec3 t1 = normalize(cross(f, vec3(0.0, 1.0, 0.0)));
    vec3 t2 = cross(t1, f);
    float fr = uMoon * FALSE_MOONS[i].w * (1.0 + uMoonSwell);
    vec2 fp = vec2(dot(d, t1), dot(d, t2)) / fr;
    fp = (fp + fp.yx * vec2(0.3, 0.12)) * vec2(0.86, 1.2);
    float off = length(fp);
    col = mix(col, tone * 0.7 + moonDisc(fp, mc) * FALSE_MOONS[i].z, (1.0 - smoothstep(1.0 - 1.6 * skyPx / fr, 1.0 + 0.6 * skyPx / fr, off)) * (1.0 - ov));
    col += mc * FALSE_MOONS[i].z * 0.16 * exp(-max(off - 1.0, 0.0) * 0.9) * step(1.0, off) * (1.0 - ov) * (1.0 - paneClear(looked));
  }
  if (uShaft > 0.001) col += shafted(d) * uShaft * (1.0 - ov);
  col = col * (1.0 - own.a) + own.rgb;
  if (uDeckA.y > 0.001) col += ringedFire(d) * uDeckA.y * (1.0 - 0.7 * ov);
  col = col * (1.0 - weather.a) + weather.rgb;
  if (uWorldA.z > 0.001) col = mix(col, gated(d, col, uTime), uWorldA.z);
  if (uLattice > 0.001) col = mix(col, lattice(d, uTime, col), uLattice); // before the moon: it hangs nearer
  float peak = onDisc > 0.0 ? dot(col, vec3(0.2126, 0.7152, 0.0722)) : 0.0;
  if (peak > ${F(MOON_FACE.most[0])}) { // her light, with that of the air and the thin cloud before her, held back softly: as the dark lifts she pales, and is no white blot
    float room = ${F(MOON_FACE.most[1])} - ${F(MOON_FACE.most[0])};
    col *= mix(1.0, (${F(MOON_FACE.most[0])} + room * (1.0 - exp((${F(MOON_FACE.most[0])} - peak) / room))) / peak, onDisc);
  }
  if (uHeat.y > 0.001) {
    float away = atan(sin(az - uHeat.x), cos(az - uHeat.x)); // to either side of the bank's bearing
    float bank = (1.0 - smoothstep(0.0, 0.34, h)) * smoothstep(-0.02, 0.02, h) * exp(-away * away / (uHeat.z * uHeat.z)); // a bank low on the horizon
    col += vec3(0.7, 0.78, 1.0) * uHeat.y * bank * (0.4 + 1.1 * smoothstep(0.3, 0.7, fbm(vec2(away * 6.0, h * 16.0) + 3.0))); // lit from within, in sheets
  }
  if (uCanopy > 0.001) col = mix(col, canopy(d, uTime, col), uCanopy);
  if (uWorldA.w > 0.001) col = mix(miasma(looked, cut, pane, col, uTime), col, 0.8 * ov);
  col += vec3(0.8, 0.85, 1.0) * uFlash * (0.5 + 0.5 * exp(-rise * 3.0)) * (1.0 - 0.6 * ov);
  col = mix(col, uFogColor, 1.0 - smoothstep(-0.09, 0.03, level)); // below the horizon the mist (2026-11-29: a hard cut at the horizon showed as a line across the sky from a hilltop, now the land has hills)
  gl_FragColor = vec4(mix(uFogColor, col, uOpen), 1.0);
}
`;
