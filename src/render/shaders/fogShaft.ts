/** Integrate transmitted and scattered light together. The same moving density (including wakes)
 * that hides the scene catches the moonlight. Both shadow cascades are shared with the surfaces. */
import { MOON_MAPS } from './moonMaps';

export const SHAFT_GLSL = /* glsl */ `
${MOON_MAPS}
uniform vec4 uShaft; // gain, average exposure, reach, unused

float moonReaches(vec3 p) {
  if (uShadow.x <= 0.0) return 1.0;
  vec3 c = (uShadowMat * vec4(p, 1.0)).xyz;
  float weight = cascadeWeight(c, 0.5);
  float nearLit = 1.0;
  if (weight > 0.0) nearLit = textureLod(uShadowMap, vec3(c.xy, c.z - 2.0 * uShadow.z), 0.0);
  if (weight >= 1.0) return nearLit;
  vec3 f = (uShadowFarMat * vec4(p, 1.0)).xyz;
  float farWeight = cascadeWeight(f, 0.7) * uShadowFar.x;
  float farLit = 1.0;
  if (farWeight > 0.0) farLit = mix(1.0, textureLod(uShadowFarMap, vec3(f.xy, f.z - uShadowFar.z), 0.0), farWeight);
  return mix(farLit, nearLit, weight);
}

// RGB is accumulated radiance, alpha the transmittance for the scene behind it.
vec4 shaftAlong(vec3 dir, float len, float jitter) {
  float reach = min(len, uFogFar);
  float start = mix(uFogStart.x, 1.15, uFlow.w);
  float span = max(0.0, reach - start);
  float edge = start;
  float through = 1.0;
  // The eased shaft strength follows cloud cover and falls to zero indoors.
  float moon = uFogAir.z * clamp(uShaft.x, 0.0, 1.0);
  vec3 tint = fogTint(dir, moon);
  vec3 light = vec3(0.0);
  bool shafts = uShaft.x > 0.0 && uShadow.x > 0.0;
  int count = shafts ? max(FOG_STEPS, SHAFT_STEPS) : FOG_STEPS;
  for (int i = 0; i < count && span > 0.0; i++) {
    // Spend more of the existing samples near the player. Integrate with
    // the true interval length to keep opacity independent of spacing.
    float f = float(i + 1) / float(count);
    float nextEdge = start + span * mix(f, f * f, 0.63 * uFlow.w);
    float stepLen = nextEdge - edge;
    float t = edge + stepLen * jitter;
    float silver, filament;
    vec3 p = uCamPos + dir * t;
    float s = fogDensity(p, t, stepLen, moon, silver, filament);
    if (s > 1e-4) {
      float keep = exp(-s * stepLen);
      vec3 litMist = tint * (1.0 + silver * uFogAir.z * 0.45);
      litMist += uFogColor * vec3(0.10, 0.52, 0.60) * filament;
      if (shafts && t < uShaft.z) {
        float gain = uShaft.x * (1.0 - smoothstep(uShaft.z * 0.8, uShaft.z, t));
        litMist *= max(0.08, 1.0 + gain * (moonReaches(p) - uShaft.y));
      }
      light += through * (1.0 - keep) * litMist;
      through *= keep;
      if (through < 0.001) break;
    }
    edge = nextEdge;
  }
  return vec4(light, through);
}
`;
