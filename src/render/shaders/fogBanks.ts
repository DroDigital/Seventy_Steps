/**
 * 2026-12-15, the mist's formations (data/fogBanks.ts): the banks that roll over the land and stand as high as
 * the trees, and the ceiling of cloud the hills climb into, as one density the fog's march (fog.ts, fogShaft.ts)
 * gathers with the low mist. Their plan is the mist's own noise warped by a slower field of itself that drifts
 * and changes through time, so their edges curl and part as a fluid's do; within them billows roll upward and
 * fold about the same warp; the bodies that part the low mist (the wakes, the local current of mistFlow.ts) part
 * their feet too. render/fogBankField.ts is the same on the CPU, line for line.
 */

import { FORMATION } from '../../data/fogBanks';
import { WATER_MIST } from '../../data/waterTuning';

const f = (n: number): string => n.toFixed(4);

export const FOG_BANKS_GLSL = /* glsl */ `
uniform vec4 uBank; // the banks: density at a heart, the height the tallest crowns reach, the noise level they gather above, 1 / their span
uniform vec4 uDeck; // the ceiling: density, its underside's height (world y), its depth, the noise level it gathers above
uniform vec4 uBankDrift; // how far the wind has carried them (x, z metres), their own time (in noise units), and w: the share they open overhead as the mind fails, so the wrong stars are seen (data/fogBanks.ts FORMATION.skyOpen; one vector, for the post pass's uniform budget, tests/lanternShafts.test.ts)

// What is left of them along a ray that climbs dir.y, t metres out: as the mind fails they part overhead (the low-sanity stars are
// not hidden), and at the end of their reach they thin into the sky rather than stopping.
float formationSky(vec3 dir, float t) {
  return (1.0 - uBankDrift.w * smoothstep(${f(FORMATION.skyRise[0])}, ${f(FORMATION.skyRise[1])}, dir.y)) * (1.0 - smoothstep(${f(FORMATION.tail * 0.6)}, ${f(FORMATION.tail)}, t));
}

// The banks' and the ceiling's density at p, t metres from the lens; push, metres the local current carries their feet;
// clear, the share of them a body has pushed aside. light: how lit their matter is, against the low mist's 1 (a bank's
// heart and the ceiling's underside dark, a crown lit).
float formations(vec3 p, float t, vec2 push, float clear, out float light) {
  light = 1.0;
  if (uBank.x <= 0.0 && uDeck.x <= 0.0) return 0.0;
  float near = smoothstep(${f(FORMATION.near[0])}, ${f(FORMATION.near[1])}, t) * (1.0 - clear);
  if (near <= 0.0) return 0.0;
  float up = max(p.y - uFog.z, 0.0);
  vec2 w = p.xz - uBankDrift.xy - push;
  vec2 s = w * uBank.w;
  float time = uBankDrift.z;
  vec2 warp = vec2(fogNoise(vec3(s * 0.5, time)), fogNoise(vec3(s.yx * 0.5 + 5.3, time + 3.7))) - 0.5;
  vec2 sw = s + warp * 1.7;
  // (the billows travel with the banks, at FORMATION.drift of the wind, but not on the banks' own drift: that is moved to hold the banks
  // still about the investigator as their span eases between realms, volumetricFog.ts holdSpan, and the billows, metres across, would slide
  // with it. The low mist's drift is the wind's whole travel, so a share of it is the banks' travel, and no input more is asked of the pass.)
  vec2 rolls = p.xz - uFogDrift.xy * ${f(FORMATION.drift)} - push;
  float billow = fogNoise(vec3(rolls.x * 0.09 + warp.x * 2.0, up * 0.11 - uFogDrift.z * ${f(FORMATION.rise)}, rolls.y * 0.09 + warp.y * 2.0));
  float roll = smoothstep(0.22, 0.82, billow); // the billows sharpened: dense rolls with thin air folded between, their crests lit
  float d = 0.0, lit = 0.0;
  if (uBank.x > 0.0) {
    float cover = fogNoise(vec3(sw, time * 1.5 + 11.0));
    float mask = smoothstep(uBank.z - 0.06, uBank.z + 0.12, cover);
    if (mask > 0.0) {
      float heart = smoothstep(uBank.z, uBank.z + 0.28, cover);
      float top = uBank.y * (0.3 + 0.7 * heart);
      float edge = up + (billow - 0.5) * top * 0.7;
      float b = uBank.x * mask * (1.0 - smoothstep(top * 0.55, top, edge)) * (0.3 + 1.4 * roll) * mix(1.0, ${f(WATER_MIST.bank)}, waterShare(p.xz)); // (2026-12-23: thinner over open water; not on the CPU, which asks only where the investigator stands)
      d += b;
      lit += b * mix(0.62, 1.22, smoothstep(top * 0.3, top, edge)) * (0.72 + 0.5 * roll);
    }
  }
  if (uDeck.x > 0.0) {
    float h = p.y - uDeck.y + (billow - 0.5) * uDeck.z * 0.8;
    float band = smoothstep(0.0, uDeck.z * 0.3, h) * (1.0 - smoothstep(uDeck.z * 0.55, uDeck.z, h));
    if (band > 0.0) {
      float cover = fogNoise(vec3(sw * 1.6 + 23.0, time * 2.0 + 7.0));
      float k = uDeck.x * band * smoothstep(uDeck.w - 0.05, uDeck.w + 0.1, cover) * mix(1.0, ${f(WATER_MIST.deck)}, waterShare(p.xz));
      d += k;
      lit += k * mix(0.4, 0.85, clamp(h / uDeck.z, 0.0, 1.0)); // (its underside dark: it is lit from above, and the night has little to give it)
    }
  }
  if (d <= 1e-6) return 0.0;
  light = lit / d;
  return d * near;
}
`;
