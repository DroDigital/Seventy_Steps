/**
 * Volumetric fog (playtest round 16), a chunk of the post pass: each pixel's ray is marched from the
 * lens to what it struck (the scene's depth) or FOG.far metres, through a low mist that pools about the
 * investigator's ground and clears above it, gathered in drifts of slow noise carried by the wind, and
 * a thin haze that reaches the lamps' height. Round 23: the mist is grey, with a hint of its realm,
 * brighter in the moon's quarter of the sky (as the sky's own haze is), and low, so the sky and the
 * upper parts of things keep their dark; the picture was washed all over in an olive haze before. The
 * world's own lights, the lantern and the nearest lamps, glow in it, each in closed form along the
 * whole ray (a few samples would miss a lamp's halo). The march starts at a stable sub-step offset
 * per pixel to break up bands without temporal shimmer. Round 80: the moon's shafts cut into it (fogShaft.ts), a window's glow
 * poured outward and a lamp's let hang, and its fine wisps and its banks moved on their own (volumetricFog.ts). Round 116: the lantern's
 * glow is cut by its own shadows (fogLantern.ts). 2026-12-30: the land's mist and that of a room under a roof are two, each where it is (render/roofMap.ts): one looks
 * into a hall whose own thin mist lies on its floor, and walks out of the land's as it pours in over the sill, and nothing changes as the lens goes through the door.
 */

import { MIST_NOISE_GLSL } from '../mistNoise';
import { FOG } from '../../data/playTuning';
import { THRESHOLD } from '../../data/fogs';
import { LAMP_SHAFT, LIVING } from '../../data/mistLight';
import { WATER_MIST } from '../../data/waterTuning';
import { SHAFT_GLSL } from './fogShaft';
import { FOG_BANKS_GLSL } from './fogBanks';
import { FOG_LAMPS_GLSL } from './fogLamps';
import { FOG_LANTERN_GLSL } from './fogLantern';
import { BLAST_GLSL } from './blast';
import { LAMP_SLOTS, WINDOW_LIGHT_GLSL } from './common';

/** The most bodies that part the mist at once (data/fxTuning.ts MIST_WAKES.slots). */
export const WAKE_SLOTS = 8;
const FINE = { c: Math.cos(LIVING.fine.turn).toFixed(4), s: Math.sin(LIVING.fine.turn).toFixed(4), speed: LIVING.fine.speed.toFixed(3) };

/** How bright a mist of `own` is let be where its realm's is `full` (their brightest channels): `mistScale` below, in TypeScript, for the tests. */
export function mistShown(own: number, full: number): number {
  const { knee, most, pale, from } = FOG.bright;
  const t = Math.min(1, Math.max(0, (full - from[0]) / (from[1] - from[0])));
  const room = full * (most + (pale - most) * t * t * (3 - 2 * t) - knee);
  return own <= full * knee ? own : full * knee + room * (1 - Math.exp((full * knee - own) / room));
}

export const FOG_GLSL = /* glsl */ `
uniform sampler2D tDepth;
uniform mat4 uProjInv;
uniform mat4 uCamWorld;
uniform vec3 uCamPos;
uniform vec4 uFog; // the low mist: density per metre at the ground (0: none), metres it thins over, the ground's height, patchiness
uniform vec4 uFogAir; // the thin haze: density per metre, metres it thins over; how much brighter the mist is in the moon's quarter (0..1); how far its banks swell and thin as they roll (round 80)
uniform vec3 uFogColor; // the mist's own tint
uniform vec3 uMoonDir; // toward the moon
uniform vec3 uFogDrift; // how far the wind has carried it (x, z metres), and time
uniform vec4 uCrypt; // the mist under a roof (the four above are the open air's): density per metre at the floor, metres it thins over, its haze's density per metre, patchiness
uniform vec4 uCryptColor; // its tint, and the share of the cold tide about the feet that lies there
uniform vec2 uGulf; // 1: what hangs here hangs over nothing, and the mist that has gone over its edge falls; the metres it thins over as it does
uniform vec2 uCryptFloor; // 1: it lies on each room's own floor; 0: about the investigator's ground, as the open air's does (a stair that hangs in the dark). And the brightest channel of its colour at full, as uShaft.w is the open air's
uniform sampler2D tRoofMap; // what is under a roof about the investigator (render/roofMap.ts): how far, the roof's height, the floor's
uniform vec4 uRoofMap; // where that map begins (x, z), 1 / its span (0: no roof is near), and the height the other two are told from
uniform vec2 uFogStart; // metres from the lens where the mist begins to gather, and where it is whole: the ground about the investigator stays crisp
uniform float uFogLantern; // how strongly the investigator's own lantern shines in it (the lamps' is uFogGlow)
uniform vec3 uFlameCavern; // centre xz and half-width of the great fire's cavern, zero anywhere else (a GLSL comment ships in the bundle: no place's name here, the demo's leak check reads it)
uniform float uFogGlow; // how strongly the lights shine in it
uniform vec3 uLanternPos;
uniform vec3 uLanternColor;
uniform float uLanternRange;
uniform float uLanternDecay;
uniform vec4 uLamps[${LAMP_SLOTS}];
uniform vec3 uLampColors[${LAMP_SLOTS}];
uniform int uWakeCount; // how many bodies are parting the mist (round 83: render/mistWakes.ts)
uniform vec4 uWakeSeg[${WAKE_SLOTS}]; // each: from where it is (x, z) back along its trail to where the trail ends (x, z)
uniform vec4 uWakeInfo[${WAKE_SLOTS}]; // each: its breadth, how much it clears, the height it clears to, how far it turns the mist
${WINDOW_LIGHT_GLSL}
uniform vec4 uLampAim[${LAMP_SLOTS}]; // where each light throws its glow (round 80): a unit direction, and how sharply it holds to it (0: all round)
${FOG_LANTERN_GLSL}
${FOG_LAMPS_GLSL}
${BLAST_GLSL}

${MIST_NOISE_GLSL}
uniform sampler2D tWaterMap; // where water lies about the investigator, 1 over it (render/waterMap.ts; 2026-12-23)
uniform vec4 uWaterMap; // where the map begins (x, z), 1 / its span, and whether there is any
// The mist lies thin over water, which it hid: the share of open water under p.
float waterShare(vec2 p) {
  return uWaterMap.w > 0.0 ? textureLod(tWaterMap, (p - uWaterMap.xy) * uWaterMap.z, 0.0).r : 0.0;
}
${FOG_BANKS_GLSL}
// The share of the land's tall formations (its banks, its ceiling) that stands there, up metres over its ground: they stand as high as they like out of doors, and what comes in at one lies along the floor, so a hall is waded into and its far wall stands clear.
float overLand(float under, float up) {
  return (1.0 - under) * (1.0 - min(1.0, under * 10.0) * smoothstep(${THRESHOLD.pour[0].toFixed(2)}, ${THRESHOLD.pour[1].toFixed(2)}, up));
}
// The low mist at a height over its ground, a share of the way under a roof: the open air's, and the room's own.
float lowMist(float up, float under) {
  return mix(uFog.x * exp(-up / uFog.y), uCrypt.x * exp(-up / uCrypt.y), under);
}
// What is left of the mist that has fallen from the floor it lay on.
float fallen(float y, float ground) {
  return uGulf.x > 0.0 ? exp(min(y - ground, 0.0) / uGulf.y) : 1.0;
}
// How far p is under a roof (0 in the open air and above it, 1 well within), and the height of the ground its mist lies on.
vec2 roofOver(vec3 p) {
  vec2 at = (p.xz - uRoofMap.xy) * uRoofMap.z;
  if (uRoofMap.z <= 0.0 || min(at.x, at.y) <= 0.0 || max(at.x, at.y) >= 1.0) return vec2(0.0, uFog.z);
  vec3 roof = textureLod(tRoofMap, at, 0.0).xyz;
  float under = roof.x * (1.0 - smoothstep(roof.y - 0.3, roof.y, p.y - uRoofMap.w));
  return vec2(under, mix(uFog.z, uRoofMap.w + roof.z - 0.3, under * uCryptFloor.x));
}
uniform sampler2D tFlow; // horizontal velocity, dye density, fluid mask
uniform vec4 uFlow; // left, bottom, inverse span, active

// What the bodies moving through the mist do to it at p: x, the share of it cleared; yz, how far it is carried round the edge (metres).
vec3 wakeAt(vec3 p) {
  vec3 w = vec3(0.0);
  float up = max(p.y - uFog.z, 0.0);
  for (int i = 0; i < ${WAKE_SLOTS}; i++) {
    if (i >= uWakeCount) break;
    vec4 s = uWakeSeg[i];
    vec4 f = uWakeInfo[i];
    vec2 pa = p.xz - s.xy;
    vec2 ba = s.zw - s.xy;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0); // 0 at the body, 1 at the end of its trail
    vec2 off = pa - ba * h;
    float d = length(off);
    float k = (1.0 - smoothstep(0.0, f.x * (1.0 + 0.7 * h), d)) * f.y * (1.0 - 0.7 * h) * (1.0 - smoothstep(0.35 * f.z, f.z, up));
    w.x += k;
    w.yz += vec2(-off.y, off.x) / max(d, 0.05) * k * f.w * f.x;
  }
  w.x = min(w.x, 0.88);
  return w;
}

// Stretch the noise into horizontal curls. A slower bank lifts and folds the
// smaller streams crossing it. The last octave fades as the march gets coarser.
const vec3 BANK_SCALE = vec3(0.091, 0.35, 0.091);
// Within the hot chamber the dense stair mist survives chiefly at the walls.
// Sample in world space so the doorways and the stairs beyond keep their mist.
float cavernMist(vec3 p) {
  if (uFlameCavern.z <= 0.0) return 1.0;
  vec2 offset = abs(p.xz - uFlameCavern.xy) / uFlameCavern.z;
  return mix(0.13, 1.0, smoothstep(0.67, 1.0, max(offset.x, offset.y)));
}

float fogDensity(vec3 p, float t, float stepLen, float moonlight, out float silver, out float filament, out float body, out float under) {
  filament = 0.0;
  silver = 0.0;
  body = 1.0;
  vec2 roof = roofOver(p);
  under = roof.x;
  float moon = moonlight * (1.0 - under);
  float patchy = mix(uFog.w, uCrypt.w, under);
  float up = max(p.y - roof.y, 0.0);
  float distant = smoothstep(uFogStart.x, uFogStart.y, t);
  float fell = fallen(p.y, roof.y);
  float low = lowMist(up, under) * cavernMist(p) * fell;
  vec2 uv = (p.xz - uFlow.xy) * uFlow.z;
  float local = uFlow.w * (1.0 - smoothstep(0.30, 0.48, length(uv - 0.5)))
              * (1.0 - smoothstep(1.05, 2.45, up)) * smoothstep(1.15, 3.6, t);
  vec2 push = vec2(0.0);
  float dye = 0.0;
  if (local > 0.0) {
    vec4 flow = textureLod(tFlow, uv, 0.0);
    push = (flow.rg * 255.0 - 128.0) / 31.0 * local;
    dye = flow.b * 2.55 * flow.a;
  }
  // 2026-12-15: the banks and the ceiling (fogBanks.ts). The same current and wakes that part the low mist part
  // their feet: a body walking through a bank leaves a lane behind it, and the current's emptied channels are clear.
  // (Only their feet: above 6 m no wake is sought for them, so the march's high and far samples skip the wakes' loop.)
  float feet = 1.0 - smoothstep(2.0, 6.0, up);
  vec3 wake = uWakeCount > 0 && (low > 1e-4 || (uBank.x > 0.0 && feet > 0.0)) ? wakeAt(p) : vec3(0.0);
  float formLight = 1.0;
  float land = overLand(under, up);
  float form = land > 0.0 ? formations(p, t, (push * 0.65 + wake.yz) * feet, (wake.x + local * 0.6 * (1.0 - min(dye, 1.0))) * feet, formLight) * formationSky(normalize(p - uCamPos), t) * land : 0.0;
  if (local + distant <= 0.0) {
    body = formLight; // (all there is here is the formations: their own light, a bank's heart dark as it is past FOG.start)
    return form;
  }
  low *= 1.0 - wake.x;
  if (low > 1e-4) low *= mix(1.0, ${WATER_MIST.low.toFixed(3)}, waterShare(p.xz));
  if (low > 1e-4) low *= blastMist(p.xz, uFogDrift.z); // (round 116: a blast's wave throws it out of its ring: blast.ts)
  if (low > 1e-4) {
    vec2 wind = uFogDrift.xy + push * 0.65;
    vec3 q = (p - vec3(wind.x + wake.y, 0.0, wind.y + wake.z)) * BANK_SCALE;
    q.y -= uFogDrift.z * 0.024;
    float bank = fogNoise(q) - 0.5;
    vec2 fast = vec2(wind.x * ${FINE.c} - wind.y * ${FINE.s}, wind.x * ${FINE.s} + wind.y * ${FINE.c}) * ${FINE.speed};
    vec3 q2 = (p - vec3(fast.x + wake.y, 0.0, fast.y + wake.z)) * vec3(0.21, 1.15, 0.21);
    q2 += vec3(0.7, -1.65, 0.5) * bank + vec3(7.3, -uFogDrift.z * 0.065, 3.2);
    float curl = fogNoise(q2) - 0.5;
    // Outside the local flow, the last octave contributes only until its weight reaches zero.
    float fine = 1.0 - smoothstep(0.9, 3.2, stepLen);
    float lace = local > 0.0 || fine > 0.0 ? fogNoise(q2.zyx * vec3(2.1, 1.9, -2.1) + curl * 1.3 + 9.4) - 0.5 : 0.0;
    float n = bank + 0.72 * curl + 0.42 * lace * fine;
    float crest = smoothstep(-0.19, 0.32, n);
    // Loft isolated heads above the bank while leaving open lanes between them.
    float loft = smoothstep(0.0, 0.42, bank) * smoothstep(0.0, 2.0, up / uFog.y);
    // A cold, low tide rolls in beneath the high banks. Lift a ragged
    // surface around moving dye instead of brightening the whole volume.
    // Curl narrow strands along the interface between currents, strongest
    // where displaced mist piles up on the sides of a moving body.
    float tide = 0.0, fold = 0.0, eddy = 0.0;
    if (local > 0.0) {
      float strand = 1.0 - smoothstep(0.025, 0.21, abs(curl + 0.52 * lace + 0.28 * bank));
      float height = 0.86 + 0.55 * dye + 0.55 * curl + 0.35 * bank + 0.38 * strand;
      fold = 1.0 - smoothstep(height - 0.42, height + 0.25, up);
      eddy = min(length(push), 1.0);
      local *= mix(1.0, uCryptColor.w, under); // (2026-12-30: it runs on under a roof, where a thin sheet of it lies on the floor)
      tide = local * dye * fold * (1.8 + 2.2 * crest + 0.85 * eddy + 1.45 * strand);
      filament = local * strand * fold * smoothstep(0.25, 0.95, up) * min(dye, 1.0) * (0.45 + eddy);
    }
    low *= distant * mix(1.0, 0.04 + (2.45 + 1.65 * loft) * crest, patchy) + tide;
    silver = patchy * smoothstep(0.3, 0.95, crest) * smoothstep(0.1, 0.9, up);
    // One directional density probe approximates self-shadowing. Reuse the
    // advected bank coordinates so the shade travels with the volume.
    if (moon > 0.0) {
      float overhead = fogNoise(q + uMoonDir * BANK_SCALE * 2.4) - 0.5;
      float exposed = smoothstep(-0.26, 0.32, bank - overhead);
      float shade = smoothstep(-0.12, 0.36, overhead);
      float relief = silver * (0.32 + 1.18 * exposed) - 0.64 * patchy * shade;
      silver = mix(silver, relief, moon);
    }
    silver += local * fold * (0.25 + 0.65 * eddy);
    // ...and over minutes whole banks thicken and thin as they roll across the land (a few sines, no noise to pay for).
    low *= 1.0 + (1.0 - under) * uFogAir.w * 0.8 * sin(dot(p.xz, vec2(0.021, 0.014)) + uFogDrift.z * 0.05 + 1.7 * sin(dot(p.xz, vec2(-0.011, 0.019)) - uFogDrift.z * 0.031));
  }
  float air = distant * mix(uFogAir.x, uCrypt.z, under) * exp(-up / uFogAir.y) * fell;
  body = mix(1.0, formLight, form / max(low + air + form, 1e-5));
  return low + air + form;
}

// The mist's own light toward a direction: its tint, and more of it in the moon's quarter, less in the far one.
vec3 fogTint(vec3 dir, float moon) {
  // (2026-12-15: straight up or down the ray has no bearing, and its side flickered between the moon's and the far one; it fades to an even half there)
  float side = 0.5 + 0.5 * dot(normalize(dir.xz + vec2(1e-4)), normalize(uMoonDir.xz + vec2(1e-4))) * smoothstep(0.05, 0.35, length(dir.xz));
  // Henyey-Greenstein phase relative to isotropic scattering. Keep an
  // ambient floor and bound the peak when looking directly into the moon.
  float mu = clamp(dot(dir, uMoonDir), -1.0, 1.0);
  const float g = 0.52;
  float d = 1.0 + g * g - 2.0 * g * mu;
  float phase = (1.0 - g * g) * inversesqrt(d) / d;
  float scatter = mix(pow(max(0.0, mu), 8.0), (phase - 0.25) * 0.16, moon);
  scatter /= 1.0 + 1.8 * max(0.0, scatter); // (2026-12-31: under a low moon one looks down the peak of it along the whole horizon, and the mist there burned out into flat plates of colour)
  vec3 rim = mix(uFogColor, vec3(0.72, 0.82, 1.0), 0.38);
  return uFogColor * mix(1.0, 0.68 + 0.76 * side * side, uFogAir.z)
       + rim * (0.78 * uFogAir.z * scatter);
}

// The glow a light at c (colour col, reach range) casts into the mist along the ray o + d·t, t in
// [0, len], in closed form: the integral of 1 / (1 + k·r²) along the line, windowed to its reach,
// weighed by the mist's thickness at the ray's nearest point and dimmed by the mist before it. Round 80: aim (a direction and a
// sharpness) lets a window pour its light outward and a lamp's hang downward, by where the ray's nearest point lies from the light.
vec3 glowAlong(vec3 o, vec3 d, float len, vec3 c, vec3 col, float range, float k, vec4 aim, vec4 plane) {
  vec3 oc = c - o;
  float t0 = dot(oc, d);
  float h2 = max(dot(oc, oc) - t0 * t0, 0.0);
  if (h2 >= range * range) return vec3(0.0);
  float s0 = max(-t0, -range);
  float s1 = min(len - t0, range);
  // Only the ray in front of a window's glass gathers its glow. Other lights have a zero plane.
  float side = dot(plane.xz, o.xz) + plane.w; // (its y is another thing: shaders/common.ts)
  float slope = dot(plane.xz, d.xz);
  if (abs(slope) < 1e-5) {
    if (side < 0.0) return vec3(0.0);
  } else {
    float crossing = -side / slope - t0;
    if (slope > 0.0) s0 = max(s0, crossing);
    else s1 = min(s1, crossing);
  }
  if (s1 <= s0) return vec3(0.0);
  float a = 1.0 + k * h2;
  float q = sqrt(k / a);
  float along = (atan(s1 * q) - atan(s0 * q)) / sqrt(k * a);
  vec3 near = o + d * clamp(t0, 0.0, len);
  vec2 roof = roofOver(near); // (2026-12-30: a lamp glows in the mist of its own place, wherever it is seen from)
  float up = max(near.y - roof.y, 0.0);
  float mist = mix(uFog.x, uCrypt.x, roof.x), haze = mix(uFogAir.x, uCrypt.z, roof.x);
  float thick = fallen(near.y, roof.y) * lowMist(up, roof.x) * cavernMist(near) * mix(1.0, ${WATER_MIST.low.toFixed(3)}, waterShare(near.xz)) + haze * exp(-up / uFogAir.y);
  // Ragged edges in the pool of light, steady at its bright core.
  vec3 drift = near - vec3(uFogDrift.x, 0.0, uFogDrift.y);
  float veil = fogNoise(drift * vec3(0.34, 1.35, 0.34) + uFogDrift.z * 0.035);
  thick *= 1.0 + mix(uFog.w, uCrypt.w, roof.x) * smoothstep(0.05, 2.0, h2) * (veil - 0.5) * 1.5;
  float formLight;
  float land = overLand(roof.x, up);
  float form = land > 0.0 ? formations(near, clamp(t0, 0.0, len), vec2(0.0), 0.0, formLight) * formationSky(d, clamp(t0, 0.0, len)) * land : 0.0; // (2026-12-15: a lamp in a bank glows in it, and a bank before a lamp hides it)
  thick += form;
  float cone = 1.0;
  if (aim.w > 0.0) {
    vec3 off = near - c;
    cone = mix(1.0, smoothstep(-0.15, 0.85, dot(normalize(off + vec3(1e-4)), aim.xyz)), aim.w * smoothstep(0.2, 1.2, length(off)));
  }
  return col * cone * along * thick * (1.0 - h2 / (range * range)) * exp(-(haze + mist * 0.2 + form * 0.5) * 0.6 * clamp(t0, 0.0, len));
}

${SHAFT_GLSL}

// What the mist's own light (rgb, and in alpha the share of the scene it lets through) is multiplied by to stay within the colours the realm has for
// it (2026-12-29, FOG.bright): judged by how bright it is where it stands, not by how much of it there is, so a thin bright veil is eased as a
// wall is. In a flash of lightning the whole mist is brighter, and may be.
float mistScale(vec4 mist, float full) {
  float own = max(max(mist.r, mist.g), mist.b) / max(1.0 - mist.a, 1e-3);
  float knee = full * ${FOG.bright.knee.toFixed(4)};
  float room = full * mix(${FOG.bright.most.toFixed(4)}, ${FOG.bright.pale.toFixed(4)}, smoothstep(${FOG.bright.from[0].toFixed(4)}, ${FOG.bright.from[1].toFixed(4)}, full)) - knee;
  if (own <= knee || room <= 0.0) return 1.0;
  return (knee + room * (1.0 - exp((knee - own) / room))) / own;
}

// rgb: the light the mist adds along the ray; a: the share of what lies behind that shows through.
vec4 fogAlong(vec3 view, float jitter) {
  if (max(uFog.x, uCrypt.x) <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  vec3 ray = mat3(uCamWorld) * view;
  float len = length(ray);
  vec3 dir = ray / max(len, 1e-4);
  float full;
  vec4 mist = shaftAlong(dir, len, jitter, full);
  vec3 light = mist.rgb * mistScale(mist, full);
  float k = uLanternDecay * 2.0;
  vec3 halo = glowAlong(uCamPos, dir, len, uLanternPos, uLanternColor * uFogLantern, uLanternRange * 1.2, k, vec4(0.0), vec4(0.0));
  if (dot(halo, vec3(0.333)) > LANTERN_SHAFT_LEAST) halo *= lanternShaft(uCamPos, dir, len, uLanternRange * 1.2, k, jitter); // (round 116: cut by its own shadows, fogLantern.ts; not marched where the halo is too faint for its cut to show)
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    float faint = uLampAim[i].w < 0.0 ? -uLampAim[i].w : 1.0; // (a ship's lanterns, many and close together, light her and hardly the mist)
    if (l.w <= 0.0) continue;
    vec3 glow = faint * glowAlong(uCamPos, dir, len, l.xyz, uLampColors[i] * uFogGlow, l.w, k, max(uLampAim[i], vec4(-1.0, -1.0, -1.0, 0.0)), uLampPlane[i]);
    if (uLampSlot[i] > -0.5 && dot(glow, vec3(0.333)) > ${LAMP_SHAFT.least.toFixed(4)}) glow *= lampShaft(i, uCamPos, dir, len, l, k, jitter); // (2026-12-31: a figure before a street lamp cuts its glow)
    halo += glow;
  }
  // These halos are added after scene tone mapping. Ease their sum toward one limit
  // so a bank of candles keeps its colour without washing out the stone behind it.
  float peak = max(max(halo.r, halo.g), halo.b);
  light += halo / (1.0 + peak / ${FOG.glowLimit.toFixed(4)});
  return vec4(light, mist.a);
}
`;
