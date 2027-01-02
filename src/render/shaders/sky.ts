/**
 * The night sky (playtest round 4): drawn first, behind everything, on a sphere about the camera.
 * Round 32: the realm's own colours (data/looks.ts): its horizon, which the land's far edge melts
 * into, rising to its zenith, a moonlit glow along the horizon, strongest on the moon's side (so far
 * roofs, trees and hills stand against it as silhouettes), stars that twinkle, slow cloud, and the
 * moon itself with its maria and halo. Round 34: the Milky Way, a band of star-dust across it; over
 * the cold realms the aurora, curtains of pale light low in the north; and now and then a falling
 * star. The post pass grades and dithers it like everything else. Round 73: the Outer Dark's dimensions hang their own things in it (skyCosmos.ts).
 * Round 80: it answers the weather and the hours (render/atm/sky.ts): a cloud ceiling that closes in rain and storm (`uOver`) and a bank over the moon on a clear night (`uVeil`) with the thin cloud's ring,
 * a cloud belly lit by the lightning in its structure; an afterglow, a false dawn and stars that wheel (`uHour`, `uTurn`); heat lightning on a far horizon (`uHeat`); the moon swollen and soured by a failing mind,
 * and the Alignment, the stars fallen into the Elder Sign (`uOmen`; shaders/skyOmen.ts).
 * 2026-11-25: a failing mind's stars spin (`uCrawl`, summed on the CPU at the pace fx.ts `spinOf` sets: still in a sound mind, wild at the last),
 * and a fast one is drawn with a streak behind it (`uTrail`, `stars`). 2026-11-29: they turn about the pole the night wheels on, not the zenith, the ones gone wrong
 * are the anomaly colours and streak into them, and the great stars kindle among them (shaders/skyWrong.ts).
 * 2026-12-29: and once, and small in the last part of every later night, the thing between Hydra and Argo Navis (docs/OUTSIDENESS.md 4): a part of the sky, between its stars and its clouds (shaders/claimAir.ts).
 */

import { MOON_GLOW } from '../../data/moonlight';
import { HDR } from '../../data/fxTuning';
import { HOURS } from '../../data/hours';
import { WRONG_STARS } from '../../data/skyAir';
import { CLAIM_AIR_GLSL } from './claimAir';
import { CLOUDS_GLSL } from './clouds';
import { COSMOS_GLSL } from './skyCosmos';
import { FACE_GLSL } from './skyFace';
import { OMEN_GLSL } from './skyOmen';
import { SKY_TONE_GLSL } from './skyTone';
import { WRONG_AXIS, WRONG_GLSL } from './skyWrong';

const F = (n: number): string => n.toFixed(2);

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_FRAG = /* glsl */ `
varying vec3 vDir;
uniform float uTime;
uniform vec3 uFogColor; // what the land fades into: below the horizon, and under a roof
uniform vec3 uHorizon; // the sky at the horizon...
uniform vec3 uZenith; // ...and overhead
uniform vec3 uMoonColor;
uniform vec3 uMoonDir;
uniform float uMoon; // the moon's radius, radians (0: none)
uniform float uStars; // density
uniform float uClouds; // cover
uniform float uHaze; // the horizon's moonlit glow
uniform float uOpen; // 0 under a roof or in a dungeon: the fog's colour alone
uniform float uWrong; // 0..1: a failing mind's stars, which crowd, flicker and take the wrong colour
uniform float uCrawl; // radians they have spun about their axis (shaders/skyWrong.ts): summed on the CPU at the pace the mind sets (sky.ts, fx.ts spinOf), so a change in it changes the pace, never the place
uniform float uTrail; // radians of that spin a fast star's streak shows behind it (0: none; at most WRONG_STARS.streak)
uniform float uFlicker; // the phase their flicker has quickened by, summed the same way
uniform vec2 uClaimKeeps; // how far they all twinkle together, and how bright they are in that now, -1 to 1 (data/claimNights.ts)
uniform float uFlash; // a lightning stroke's light on the sky (lightning.ts)
uniform float uMilky; // the Milky Way's strength
uniform float uAurora; // the aurora's
uniform float uMeteors; // the share of turns (eleven seconds each) that have a falling star
uniform float uOver; // 0..1: the cloud ceiling a spell of rain or a thunderstorm closes (overcast.ts)
uniform float uVeil; // 0..1: a bank of cloud across the moon
uniform vec4 uHour; // the dusk's afterglow and the false dawn (0..1 each), and their bearings (skyHours.ts)
uniform vec3 uHourGlow; // the afterglow's colour...
uniform vec3 uHourDawn; // ...and the false dawn's
uniform float uTurn; // radians the stars have wheeled about the pole
uniform vec4 uHeat; // heat lightning: the bearing, how bright, how wide a sector, and 0 (heatLightning.ts)
uniform float uMoonSwell; // the moon's growth in a failing mind
uniform float uMoonSour; // and how far its colour has gone toward the stars' wrong violet

float hash(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 45.164))) * 43758.5453); }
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

// The Milky Way: a soft band across the sky, broken by lanes of dust.
float milkyWay(vec3 d) {
  float off = dot(d, normalize(vec3(0.35, 0.78, -0.52))); // across the plane of the band
  float dust = fbm(vec2(d.x * 5.0 + d.y * 2.0, d.z * 5.0 - d.y * 3.0) * 1.6);
  return exp(-off * off / 0.04) * (0.3 + 0.9 * smoothstep(0.3, 0.8, dust));
}

// The aurora: curtains of cold light hung low in the north, swaying, brighter toward their tops.
vec3 aurora(vec3 d, float t) {
  float az = atan(d.x, d.z);
  float band = smoothstep(0.04, 0.22, d.y) * (1.0 - smoothstep(0.42, 0.75, d.y)) * (0.5 + 0.5 * cos(az - 0.5));
  float rays = fbm(vec2(az * 7.0 + t * 0.05, t * 0.03));
  float sway = sin(az * 3.0 + t * 0.22 + 3.0 * fbm(vec2(az * 2.0, t * 0.07)));
  float curtain = smoothstep(0.4, 0.95, rays * 0.8 + 0.3 * sway + 0.25) * band;
  return mix(vec3(0.25, 0.78, 0.95), vec3(0.78, 0.9, 1.0), smoothstep(0.1, 0.55, d.y)) * curtain;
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

${COSMOS_GLSL}
${OMEN_GLSL}
${FACE_GLSL}
${SKY_TONE_GLSL}
${CLOUDS_GLSL}
${WRONG_GLSL}
${CLAIM_AIR_GLSL}

// the stars wheel about the pole the sky turns on
vec3 wheel(vec3 d, float ang) {
  vec3 k = normalize(vec3(${HOURS.pole.map(F).join(', ')}));
  float c = cos(ang);
  return d * c + cross(k, d) * sin(ang) + k * dot(k, d) * (1.0 - c);
}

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
      float lit = (0.35 + 0.65 * hash(cell + 3.1)) * (1.0 - 0.75 * along);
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
  float h = d.y;
  vec3 m = normalize(uMoonDir);
  float rise = max(h, 0.0);
  float az = atan(d.x, d.z);
  float a = acos(clamp(dot(d, m), -1.0, 1.0));
  vec3 col = skyTone(d); // the gradient and the moon's quarter shining low on it (shaders/skyTone.ts: the far silhouettes melt into the same light)
  vec3 hours = skyHours(d); // the hour's own light low on the sky
  col += hours;
  if (uNebula > 0.001) col += nebula(d, uTime) * uNebula * smoothstep(-0.02, 0.3, h); // gas behind the stars (the Outer Dark)

  float lift = smoothstep(0.0, 0.18, h); // cloud and stars thin out toward the horizon
  float ov = clamp(uOver * 1.7 - 0.7 * smoothstep(0.0, 0.9, rise), 0.0, 1.0);
  float bankCover = uVeil * (1.0 - smoothstep(0.0, 0.62, a));
  float phase = exp(-a * 3.3);
  float start = airDistance(rise, baseHeight);
  col = airAlong(d, col, start, phase);
  vec4 clouds = cloudsAlong(d, m, start, ov, bankCover, phase, hours);
  vec4 face = uFaceIn > 0.001 ? faceLight(d) * uFaceIn : vec4(0.0); // (shaders/skyFace.ts)
  clouds *= 1.0 - 0.8 * min(face.w, 1.0);
  // Cloud transmittance is applied once, after all the celestial layers.
  float parted = 1.0 - 0.8 * (1.0 - claimQuiet(d)); // (and it parts before the thing between the stars)
  clouds *= parted;
  float cloud = clouds.a;

  vec3 fig = vec3(0.0); // the Alignment: the stars fallen into a figure, which does not spin
  if (uOmen > 0.001 && dot(d, normalize(uOmenAt)) > 0.88) fig = omenLight(d);
  float dimmed = claimHush(d); // the sky's own lights are few about the thing that is not one of them
  float seen = cloud < 0.995 ? lift * dimmed : 0.0;
  float tail = 0.0;
  vec4 st = seen > 0.0 ? stars(d, tail) : vec4(0.0); // spun about the sky, and not where they were
  vec3 cell = st.yzw;
  float s = hash(cell);
  float hush = (1.0 - 0.85 * fig.z * uOmen) * (1.0 - 0.9 * min(1.0, face.z * 1.6));
  float deep = 0.4 + 0.25 * uWrong; // a failing mind's stars gutter out between their flickers, each at one to three times the quickening
  float own = sin(uTime * (1.3 + 2.5 * hash(cell + 7.7)) + uFlicker * floor(1.0 + 3.0 * hash(cell + 5.3)) + s * 60.0);
  float twinkle = max(0.0, 1.0 - deep + deep * mix(own, uClaimKeeps.y, uClaimKeeps.x));
  float gone = step(1.0 - ${F(WRONG_STARS.tinted)} * uWrong, hash(cell + 9.3)); // more of them are the wrong colours the further the mind has sunk...
  vec3 starColor = mix(vec3(0.78, 0.8, 0.82), wrongHue(hash(cell + 2.3), ${F(WRONG_STARS.pale)} * (1.0 - tail)), gone); // ...pale at the head, the colour itself down the streak
  col += starColor * st.x * (1.0 + ${F(WRONG_STARS.glow)} * gone) * hush * twinkle * seen;
  if (seen > 0.0 && uWrong > 0.001 && uStars > 0.001) col += greatStars(d, uCrawl - uTurn) * hush * seen; // and the great stars kindle among them (shaders/skyWrong.ts): none in a realm with no stars
  col += vec3(0.86, 0.86, 0.9) * (fig.x * 0.95 + fig.y * 0.4) * uOmen * smoothstep(0.0, 0.1, h);

  col += (vec3(0.74, 0.84, 0.78) * face.x * 0.72 + mix(uHorizon, uZenith, 0.3) * face.y * 0.8) * lift * dimmed;

  float clear = lift * smoothstep(0.0, 0.2, h) * dimmed;
  col += vec3(0.55, 0.6, 0.78) * milkyWay(wheel(d, uTurn)) * 0.14 * uMilky * clear * (1.0 - 0.8 * exp(-a * 2.5)); // the moon washes it out near itself
  col += aurora(d, uTime) * uAuroraTint * 0.42 * uAurora * clear;
  col += vec3(1.0, 0.97, 0.9) * meteor(d, uTime) * 0.95 * clear;
  if (uStaff > 0.001) col = mix(col, staff(d, uTime, col), uStaff);
  if (uOrbs > 0.001) col = mix(col, orbs(d, uTime, col), uOrbs);
  if (uHole > 0.001) col = mix(col, hole(d, uTime, col), uHole);
  if (uMoon > 0.0) {
    float mr = uMoon * (1.0 + uMoonSwell); // a failing mind's moon is swollen...
    vec3 mc = uMoonColor * mix(vec3(1.0), vec3(0.78, 0.6, 1.3), uMoonSour); // ...and gone sour
    vec3 t1 = normalize(cross(m, vec3(0.0, 1.0, 0.0)));
    vec3 t2 = cross(t1, m);
    vec2 mp = vec2(dot(d, t1), dot(d, t2)) / mr;
    float maria = 0.8 + 0.2 * smoothstep(0.35, 0.7, vnoise(mp * 2.2 + 4.0));
    mc *= 0.4 + 0.6 * dimmed; // (never gone)
    float disc = 1.0 - smoothstep(mr * 0.93, mr, a);
    vec3 moon = mc * maria * (1.0 - 0.22 * min(dot(mp, mp), 1.0)) * ${HDR.emit.moon.toFixed(2)}; // (2026-12-12: brighter than white, so it blooms as the brightest thing in the sky: the picture holds it)
    col = mix(col, moon, disc);
    float off = max(a - mr, 0.0);
    col += mc * (${F(MOON_GLOW.close[0])} * exp(-off * ${F(MOON_GLOW.close[1])}) + ${F(MOON_GLOW.wide[0])} * exp(-off * ${F(MOON_GLOW.wide[1])}) * (1.0 - 0.8 * ov)) * (1.0 - disc); // the halo; and its light in the air all about it, which roofs and boughs stand black against (2026-12-31)
    float ring = (a - 0.38) / 0.03;
    col += uMoonColor * 0.2 * exp(-ring * ring) * 4.0 * uVeil * (1.0 - uVeil); // the thin cloud's ring about it, at twenty-two degrees
  }
  col = claimedNight(col, clouds, d, smoothstep(-0.03, 0.05, d.y)); // the clouds before it all, and between them and the stars the thing, when it is there
  if (uLattice > 0.001) col = mix(col, lattice(d, uTime, col), uLattice); // before the moon: it hangs nearer
  if (uHeat.y > 0.001) {
    float away = atan(sin(az - uHeat.x), cos(az - uHeat.x)); // to either side of the bank's bearing
    float bank = (1.0 - smoothstep(0.0, 0.34, h)) * smoothstep(-0.02, 0.02, h) * exp(-away * away / (uHeat.z * uHeat.z)); // a bank low on the horizon
    col += vec3(0.7, 0.78, 1.0) * uHeat.y * bank * (0.4 + 1.1 * smoothstep(0.3, 0.7, fbm(vec2(away * 6.0, h * 16.0) + 3.0))); // lit from within, in sheets
  }
  if (uStorm > 0.001) col = mix(col, storm(d, uTime, col), uStorm);
  if (uCanopy > 0.001) col = mix(col, canopy(d, uTime, col), uCanopy);
  col += vec3(0.8, 0.85, 1.0) * uFlash * (0.5 + 0.5 * exp(-rise * 3.0)) * (1.0 - 0.6 * ov);
  col = mix(col, uFogColor, 1.0 - smoothstep(-0.09, 0.03, h)); // below the horizon the mist (2026-11-29: a hard cut at the horizon showed as a line across the sky from a hilltop, now the land has hills)
  gl_FragColor = vec4(mix(uFogColor, col, uOpen), 1.0);
}
`;
