/**
 * The lamps' shafts in the mist (2026-12-31; docs/ATMOSPHERE.md "The moon as the one light"), a piece of the fog march (shaders/fog.ts), as the lantern has had its
 * own since round 116 (shaders/fogLantern.ts). The glow of a street lamp, a brazier or a torch along a ray is gathered in closed form, as if nothing
 * stood in its light, so it was a round ball with people walking through it whole. Here the stretch of the ray within its reach is looked up in the lamp's own
 * shadow map (render/lampShadows.ts, the one its shadows on the ground are read from): a post, a pillar, whoever comes between throws a wedge of dark through the
 * lit mist, and it turns as they go by. Only the lamps that cast are followed, and only where their glow is bright enough for a cut to show.
 */
import { LAMP_SHAFT } from '../../data/mistLight';
import { LAMP_SLOTS } from './common';
import { LAMP_FACE_GLSL } from './lampShadow';

const f = (n: number): string => n.toFixed(4);

export const FOG_LAMPS_GLSL = /* glsl */ `
${LAMP_FACE_GLSL}
uniform float uLampSlot[${LAMP_SLOTS}];

// The share of lamp i's glow along the ray o + d·t, t in [0, len], that its light reaches (1: all of it), weighed as glowAlong gathers it.
float lampShaft(int i, vec3 o, vec3 d, float len, vec4 l, float k, float jitter) {
  int map = int(uLampSlot[i] + 0.5);
  if (uLSBias.x * uLSAt[map].w <= 0.0) return 1.0;
  vec3 oc = l.xyz - o;
  float t0 = dot(oc, d);
  float span = sqrt(max(l.w * l.w - dot(oc, oc) + t0 * t0, 0.0)) * ${f(LAMP_SHAFT.within)};
  float a = max(t0 - span, 0.0);
  float b = min(t0 + span, len);
  if (b <= a) return 1.0;
  float stepLen = (b - a) / ${f(LAMP_SHAFT.steps)};
  float sum = 0.0, weight = 0.0;
  for (int n = 0; n < ${LAMP_SHAFT.steps}; n++) {
    vec3 p = o + d * (a + stepLen * (float(n) + jitter));
    vec3 q = p - l.xyz;
    float w = 1.0 / (1.0 + k * dot(q, q));
    sum += w * lampReaches(map, p);
    weight += w;
  }
  return mix(${f(LAMP_SHAFT.floor)}, 1.0, sum / max(weight, 1e-5));
}
`;
