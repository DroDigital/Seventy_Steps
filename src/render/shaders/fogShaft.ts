/** Integrate transmitted and scattered light together. The same moving density (including wakes)
 * that hides the scene catches the moonlight. Both shadow cascades are shared with the surfaces. */
import { MOON_MAPS } from './moonMaps';
import { FORMATION } from '../../data/fogBanks';
import { SHAFT } from '../../data/mistLight';
import { SKY_REACH } from '../../data/moonlight';
import { FOG } from '../../data/playTuning';
import { SKY_KEEPS_GLSL, SKY_MAP_GLSL } from './skyMap';

export const SHAFT_GLSL = /* glsl */ `
${MOON_MAPS}
${SKY_MAP_GLSL}
${SKY_KEEPS_GLSL}
uniform vec4 uShaft; // gain, average exposure, reach, the brightest channel of the realm's mist at full (fog.ts mistScale)

float moonReaches(vec3 p) {
  if (uShadow.x <= 0.0) return 1.0;
  vec3 c = (uShadowMat * vec4(p, 1.0)).xyz;
  float weight = cascadeWeight(c, 0.5);
  float nearLit = 1.0;
  if (weight > 0.0) nearLit = textureLod(uShadowMap, vec3(c.xy, c.z - 2.0 * uShadow.z), 0.0);
  if (weight >= 1.0) return nearLit;
  vec3 f = (uShadowFarMat * vec4(p, 1.0)).xyz;
  float farWeight = cascadeWeight(f, 0.7) * step(0.5, uShadowFar.x);
  float farLit = 1.0;
  if (farWeight > 0.0) farLit = mix(1.0, textureLod(uShadowFarMap, vec3(f.xy, f.z - uShadowFar.z), 0.0), farWeight);
  return mix(farLit, nearLit, weight);
}

// RGB is accumulated radiance, alpha the transmittance for the scene behind it. full: how bright the mists on the ray are at full, the open
// air's and a room's each by the share of it that is seen (2026-12-30: what mistScale in fog.ts holds them to).
vec4 shaftAlong(vec3 dir, float len, float jitter, out float full) {
  float reach = min(len, ${FOG.far.toFixed(1)}); // (the march's reach: a constant, 2026-12-23, which leaves its uniform's place for the water map's)
  float start = mix(uFogStart.x, 1.15, uFlow.w);
  float span = max(0.0, reach - start);
  float edge = start;
  float through = 1.0;
  // The eased shaft strength follows cloud cover and falls to zero away from the open air.
  float moon = uFogAir.z * clamp(uShaft.x, 0.0, 1.0);
  vec3 tint = fogTint(dir, moon);
  vec3 light = vec3(0.0);
  float openFull = max(uShaft.w, max(max(uFogColor.r, uFogColor.g), uFogColor.b));
  float roomFull = max(uCryptFloor.y, max(max(uCryptColor.r, uCryptColor.g), uCryptColor.b));
  full = 0.0;
  bool shafts = uShaft.x > 0.0 && uShadow.x > 0.0;
  int count = shafts ? max(FOG_STEPS, SHAFT_STEPS) : FOG_STEPS;
  for (int i = 0; i < count && span > 0.0; i++) {
    // Spend more of the existing samples near the player. Integrate with
    // the true interval length to keep opacity independent of spacing.
    float f = float(i + 1) / float(count);
    float nextEdge = start + span * mix(f, f * f, 0.63 * uFlow.w);
    float stepLen = nextEdge - edge;
    float t = edge + stepLen * jitter;
    float silver, filament, body, under;
    vec3 p = uCamPos + dir * t;
    float s = fogDensity(p, t, stepLen, moon, silver, filament, body, under);
    if (s > 1e-4) {
      float keep = exp(-s * stepLen);
      vec3 litMist = mix(tint, uCryptColor.rgb, under) * body * (1.0 + silver * uFogAir.z * (1.0 - under) * 0.45); // (2026-12-30: a room's mist has no moon in it, and its own dark)
      litMist += mix(uFogColor, uCryptColor.rgb, under) * vec3(0.40, 0.45, 0.46) * filament; // (2027-01-02: in the mist's own colour; they were a cyan that lay as mint patches in a khaki air and a russet one)
      vec4 clear = under < 1.0 ? cloudsLeave(p) : vec4(1.0); // (2026-12-31: the clouds' shadows drift through the mist as they do over the land, and an alley's mist is as dark as the alley)
      if (under < 1.0) litMist *= mix(skyKeeps(skySeen(p), ${SKY_REACH.least[1].toFixed(3)}), 1.0, under);
      if (shafts && t < uShaft.z) {
        float gain = uShaft.x * (1.0 - under) * (1.0 - smoothstep(uShaft.z * 0.8, uShaft.z, t));
        float reaches = 0.0; // (asked in several places of every step, 2026-12-31: under a low moon the edges of the shadows lie along the sight, and one look a step drew them as a comb)
        int looks = gain <= 0.001 ? 0 : through * (1.0 - keep) > ${SHAFT.thin.toFixed(3)} ? SHAFT_LOOKS : 1; // (none in a room's own mist, and one where a step holds too little for a comb to show)
        for (int k = 0; k < looks; k++) reaches += moonReaches(uCamPos + dir * (edge + stepLen * (float(k) + jitter) / float(looks)));
        if (looks > 0) litMist *= max(0.08, 1.0 + gain * (reaches / float(looks) * mix(0.5, 1.0, clear.x) - uShaft.y));
      }
      litMist *= mix(clear.w, 1.0, under);
      light += through * (1.0 - keep) * litMist;
      full += through * (1.0 - keep) * mix(openFull, roomFull, under);
      through *= keep;
      if (through < 0.001) break;
    }
    edge = nextEdge;
  }
  // 2026-12-15: past the march's reach the banks and the ceiling go on (they were cut off at FOG.far, and the far land
  // stood clear behind a wall of mist): a few long steps of them alone, to the scene or the horizon.
  float tailEnd = min(len, ${FORMATION.tail.toFixed(1)});
  if (through > 0.002 && tailEnd > reach && (uBank.x > 0.0 || uDeck.x > 0.0)) {
    float tailEdge = max(reach, start);
    float tailSpan = tailEnd - tailEdge;
    for (int i = 0; i < FOG_TAIL_STEPS; i++) {
      float next = tailEdge + tailSpan / float(FOG_TAIL_STEPS);
      float stepLen = next - tailEdge;
      float t = tailEdge + stepLen * jitter;
      float body;
      vec3 p = uCamPos + dir * t;
      vec2 roof = roofOver(p);
      float s = formations(p, t, vec2(0.0), 0.0, body) * formationSky(dir, t) * overLand(roof.x, p.y - roof.y);
      if (s > 1e-4) {
        float keep = exp(-s * stepLen);
        light += through * (1.0 - keep) * tint * body * cloudsLeave(p).w;
        full += through * (1.0 - keep) * openFull;
        through *= keep;
      }
      tailEdge = next;
    }
  }
  full /= max(1.0 - through, 1e-3);
  return vec4(light, through);
}
`;
