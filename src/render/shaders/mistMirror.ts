/**
 * What a puddle shows of the mist (2026-12-31; docs/RAIN.md): the air over it, as it is seen beside it, with the halos of the lamps in it. A puddle mirrored the
 * sky's light and the mist's own colour, which on a dark night are next to nothing: what the eye sees of the mist is what the lamps light in it, and a pool under
 * a bright bank of it lay there black, or was not seen for water at all. The ray is not marched (the banks are not in it): the air thins with the height, so how
 * much of it there is along a ray that rises is said outright, and so is each lamp's glow along any ray (shaders/fog.ts glowAlong).
 */

import { FOG } from '../../data/playTuning';
import { PUDDLE } from '../../data/rainTuning';
import { LAMP_SLOTS } from './common';

/** Needs FOG_GLSL. */
export const MIST_MIRROR_GLSL = /* glsl */ `
// The mist from o along d, which rises, for len metres: rgb, its light; a, the share of what lies behind it that shows through.
vec4 mistFrom(vec3 o, vec3 d, float len) {
  if (max(uFog.x, uCrypt.x) <= 0.0) return vec4(0.0, 0.0, 0.0, 1.0);
  vec2 roof = roofOver(o);
  float up = max(o.y - roof.y, 0.0), rise = max(d.y, 0.02), climb = rise * len;
  float thins = mix(uFog.y, uCrypt.y, roof.x);
  float low = lowMist(up, roof.x) * thins * (1.0 - exp(-climb / thins));
  float haze = mix(uFogAir.x, uCrypt.z, roof.x) * exp(-up / uFogAir.y) * uFogAir.y * (1.0 - exp(-climb / uFogAir.y));
  float clear = exp(-(low + haze) / rise);
  vec4 mist = vec4(mix(fogTint(d, 0.0), uCryptColor.rgb, roof.x) * (1.0 - clear), clear);
  float full = mix(max(uShaft.w, max(max(uFogColor.r, uFogColor.g), uFogColor.b)), max(uCryptFloor.y, max(max(uCryptColor.r, uCryptColor.g), uCryptColor.b)), roof.x);
  vec3 light = mist.rgb * mistScale(mist, full);
  float k = uLanternDecay * 2.0;
  vec3 halo = vec3(0.0);
  for (int i = 0; i < ${LAMP_SLOTS}; i++) {
    vec4 l = uLamps[i];
    float faint = uLampAim[i].w < 0.0 ? -uLampAim[i].w : 1.0;
    if (l.w > 0.0) halo += faint * glowAlong(o, d, len, l.xyz, uLampColors[i] * uFogGlow, l.w, k, max(uLampAim[i], vec4(-1.0, -1.0, -1.0, 0.0)), uLampPlane[i]);
  }
  float peak = max(max(halo.r, halo.g), halo.b);
  return vec4(light + halo / (1.0 + peak / ${FOG.glowLimit.toFixed(4)}), clear);
}

// How much of a mirror a puddle is to an eye that looks on it at this cosine.
float puddleMirror(float cosV) {
  return ${PUDDLE.mirror.least.toFixed(4)} + ${(1 - PUDDLE.mirror.least).toFixed(4)} * pow(1.0 - cosV, ${PUDDLE.mirror.power.toFixed(4)});
}
`;
