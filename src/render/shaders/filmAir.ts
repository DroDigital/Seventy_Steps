/**
 * The light in a room's air (2026-12-26, asked for: better post-processing): from the lens to what each pixel shows, the air is walked in steps, and at each the sun's own shadow map
 * and the lamps' say whether their light gets there. So a beam comes through a window by its bars and its panes, is broken where somebody walks through it, and a lamp has a ball of lit
 * air about it with a shade in it behind whatever stands before the lamp. The dust in it is uneven and drifts. Found at half the picture's size, and laid together without crossing an edge.
 */

import { LAMP_SLOTS } from './common';
import { LIGHT_GLSL, VIEW_GLSL } from './filmView';

export const AIR_FRAG = /* glsl */ `
${VIEW_GLSL}
${LIGHT_GLSL}
uniform mat4 uCamWorld;
uniform vec3 uCamPos;
uniform float uTime;
uniform vec4 uAir; // how thick it is, how much of the light goes on the way it was going, metres walked, how uneven the dust is
uniform vec3 uAirTone; // what it is lit by from everywhere
uniform vec3 uLightDir;
uniform vec3 uLightColor;
uniform vec4 uLamps[${LAMP_SLOTS}];
uniform vec3 uLampColors[${LAMP_SLOTS}];
uniform float uLampSlot[${LAMP_SLOTS}];
uniform float uLampAir[${LAMP_SLOTS}]; // how much of a lamp is seen in the air (none of one that only stands for a room's own light)
uniform float uLanternDecay;
uniform sampler2D uSunMap; // the sun's two maps, what is looked at and the whole of the room (render/moonShadow.ts)
uniform sampler2D uSunFarMap;
uniform mat4 uShadowMat;
uniform vec4 uShadow;
uniform mat4 uShadowFarMat;
uniform vec4 uShadowFar;
uniform sampler2D uLSMap[3];
uniform mat4 uLSView[3];
uniform mat4 uLSProj[3];
uniform vec4 uLSInfo[3];
uniform vec3 uHood[3]; // the shades over them (filmLit.ts)

const int STEPS = 22;
const float SUN_GAIN = 0.2; // the sun's light in the air, to what it throws on a wall: a beam is seen, and what lies beyond it is too

float hash3(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float cloud(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}

float inMap(vec3 c, float from) {
  if (c.z <= 0.0 || c.z >= 1.0) return 0.0;
  vec2 e = abs(c.xy * 2.0 - 1.0);
  return 1.0 - smoothstep(from, 0.98, max(e.x, e.y));
}
float sunReaches(vec3 p) {
  if (uShadow.x <= 0.0) return 1.0;
  vec3 c = (uShadowMat * vec4(p, 1.0)).xyz;
  float weight = inMap(c, 0.8);
  float near = weight > 0.0 ? step(c.z - uShadow.z, textureLod(uSunMap, c.xy, 0.0).r) : 1.0;
  if (weight >= 1.0) return near;
  vec3 f = (uShadowFarMat * vec4(p, 1.0)).xyz;
  float far = inMap(f, 0.9) > 0.0 ? step(f.z - uShadowFar.z, textureLod(uSunFarMap, f.xy, 0.0).r) : 1.0;
  return mix(far, near, weight);
}

float lampReaches(int k, vec3 p) {
  vec4 at = uLSView[k] * vec4(p, 1.0);
  vec2 nf = uLSInfo[k].xy;
  float z = -at.z;
  float beside = uLSInfo[k].w > 1.5 ? 0.0 : 1.0; // (a beam has no light beside its map)
  if (z <= nf.x || z >= nf.y) return beside;
  vec4 c = uLSProj[k] * at;
  vec2 uv = c.xy / c.w * 0.5 + 0.5;
  if (any(lessThan(uv, vec2(0.004))) || any(greaterThan(uv, vec2(0.996)))) return beside;
  float d = k == 0 ? textureLod(uLSMap[0], uv, 0.0).r : k == 1 ? textureLod(uLSMap[1], uv, 0.0).r : textureLod(uLSMap[2], uv, 0.0).r;
  return step(z - 0.02, nf.x * nf.y / (nf.y - d * (nf.y - nf.x))) * max(beside, 1.0 - smoothstep(0.7, 0.98, 2.0 * length(uv - 0.5)));
}

// The share of a light that is thrown toward the eye, by how nearly the eye looks into it.
float thrown(float c) {
  float g = uAir.y;
  return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 p = viewAt(uv);
  vec3 ray = mat3(uCamWorld) * p;
  float whole = length(ray);
  vec3 dir = ray / whole;
  float far = min(whole, uAir.z);
  float jitter = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float step_ = far / float(STEPS);
  vec3 sun = SUN_GAIN * lightOf(uLightColor) * thrown(dot(dir, normalize(uLightDir)));
  bool lit = dot(sun, LUMA) > 1e-5;
  vec3 light = vec3(0.0);
  float through = 1.0;
  for (int i = 0; i < STEPS; i++) {
    vec3 at = uCamPos + dir * (float(i) + jitter) * step_;
    float dust = uAir.w <= 0.0 ? 1.0 : mix(1.0, 2.0 * cloud(at * vec3(1.1, 0.8, 1.1) + vec3(0.05, -0.03, 0.04) * uTime) * (0.55 + 0.9 * cloud(at * 3.1 - vec3(0.03, 0.06, 0.02) * uTime)), uAir.w);
    float thick = uAir.x * dust;
    vec3 here = uAirTone;
    if (lit) here += sun * sunReaches(at);
    for (int k = 0; k < ${LAMP_SLOTS}; k++) {
      vec4 l = uLamps[k];
      if (l.w <= 0.0 || uLampAir[k] <= 0.0) continue;
      vec3 to = l.xyz - at;
      float d = length(to);
      if (d >= l.w) continue;
      float x = d / l.w;
      float win = 1.0 - x * x * x * x;
      float reach = win * win / (1.0 + uLanternDecay * d * d);
      if (uLampSlot[k] > -0.5) {
        int m = int(uLampSlot[k] + 0.5);
        reach *= lampReaches(m, at) * mix(uHood[m].z, 1.0, smoothstep(uHood[m].y, uHood[m].x, to.y / max(d, 1e-3)));
      }
      here += lightOf(uLampColors[k]) * reach * reach * thrown(dot(dir, to / max(d, 1e-3))) * uLampAir[k];
    }
    float keep = exp(-thick * step_);
    light += through * (1.0 - keep) * here;
    through *= keep;
  }
  gl_FragColor = vec4(light, through);
}
`;

/** Laid together along \`uWay\` (pixels of its own size), from what stands about as far. */
export const AIR_CALM_FRAG = /* glsl */ `
${VIEW_GLSL}
uniform sampler2D tFrom;
uniform vec2 uWay;
void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float z = metres(uv);
  vec4 sum = vec4(0.0);
  float count = 0.0;
  for (int i = -4; i <= 4; i++) {
    vec2 at = uv + uWay * float(i) / uRes;
    float w = exp(-0.12 * float(i * i)) * smoothstep(0.16, 0.02, abs(metres(at) - z) / z);
    sum += texture(tFrom, at) * w;
    count += w;
  }
  gl_FragColor = sum / count;
}
`;
