/**
 * Which of a film's lights reach what each pixel shows (2026-12-26, asked for: better shadows): found from the picture's depth before anything is lit, for its three lamps and its sun at
 * once, and laid together over a block of four by four pixels (shaders/filmShade.ts `CALM_FRAG`), so that a soft shadow is smooth and not made of dots. Each light has a breadth: a shadow is
 * sharp where a thing stands on what it darkens and softer the further it falls (what stands between is looked for over the light's breadth, then the shadow over as much as that throws).
 * Its maps are some millimetres to a point, so the last few centimetres before a light's way is shut (a finger on paper, a button on a coat) are walked in the picture's own depth.
 */

import { VIEW_GLSL } from './filmView';

export const LIT_FRAG = /* glsl */ `
${VIEW_GLSL}
uniform sampler2D tFacing;
uniform mat4 uProj;
uniform mat4 uView;
uniform mat4 uCamWorld;
uniform sampler2D uLSMap[3]; // the lamps' depth maps (render/lampShadows.ts), and how each is looked through...
uniform mat4 uLSView[3];
uniform mat4 uLSProj[3];
uniform vec4 uLSInfo[3]; // ...near, far, a point, and whether it is drawn (0: no lamp; 2: it is a beam, and there is no light of it beside its map)
uniform vec4 uLSBias; // strength, bias, offset along the face, the lamp's breadth: metres
uniform vec3 uHood[3]; // the shade over each: the cosines its light ends between, and what comes through (render/film/filmLight.ts, lampHoods)
uniform sampler2D uSunMap; // the sun's two maps: what is looked at, and the whole of the room (render/moonShadow.ts)
uniform sampler2D uSunFarMap;
uniform mat4 uShadowMat;
uniform vec4 uShadow; // strength, a point (times how soft), bias, offset
uniform mat4 uShadowFarMat;
uniform vec4 uShadowFar;
uniform vec4 uSun; // metres its maps take in across (near, far), metres they look, how broad it is (a share of the way a shadow falls)
uniform vec3 uLightDir;
uniform vec2 uTouch; // metres walked in the picture's own depth, and how thick what stands in the way is taken to be

const int LOOK = 14;
const int TAPS = 16;
float turn, start; // the pixel's own, of its block of sixteen

vec2 point(int i, int n) {
  float a = turn + float(i) * 2.399963;
  return sqrt((float(i) + start) / float(n)) * vec2(cos(a), sin(a));
}

float lampMetres(int k, vec2 uv) {
  float d = k == 0 ? textureLod(uLSMap[0], uv, 0.0).r : k == 1 ? textureLod(uLSMap[1], uv, 0.0).r : textureLod(uLSMap[2], uv, 0.0).r;
  vec2 nf = uLSInfo[k].xy;
  return nf.x * nf.y / (nf.y - d * (nf.y - nf.x));
}

// What stands before the pixel within a few centimetres of it on the way to a light: 1 none.
float touch(vec3 p, vec3 n, vec3 way, float most) {
  float z = -p.z;
  float far = min(uTouch.x * (0.5 + 0.5 * z), most);
  vec3 from = p + n * (0.0006 + 0.0012 * z);
  for (int i = 0; i < 7; i++) {
    float k = (float(i) + start) / 7.0;
    vec3 q = from + way * far * k * k;
    vec4 c = uProj * vec4(q, 1.0);
    vec2 uv = c.xy / c.w * 0.5 + 0.5;
    if (any(lessThan(uv, vec2(0.0))) || any(greaterThan(uv, vec2(1.0)))) return 1.0;
    float gap = -q.z - metres(uv);
    if (gap > 0.0004 + 0.0008 * z && gap < uTouch.y * (0.3 + 0.7 * z)) return smoothstep(0.55, 1.0, k);
  }
  return 1.0;
}

float hooded(int k, vec3 wp) {
  vec3 to = (inverse(uLSView[k]) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - wp;
  return mix(uHood[k].z, 1.0, smoothstep(uHood[k].y, uHood[k].x, to.y / max(length(to), 1e-4)));
}

float lampLit(int k, vec3 wp, vec3 wn, vec3 p, vec3 n) {
  if (uLSInfo[k].w <= 0.0) return 1.0;
  float beside = uLSInfo[k].w > 1.5 ? 0.0 : 1.0;
  vec4 lp = uLSView[k] * vec4(wp + wn * uLSBias.z, 1.0);
  float z = -lp.z;
  vec2 nf = uLSInfo[k].xy;
  if (z <= nf.x || z >= nf.y) return beside;
  vec4 cl = uLSProj[k] * lp;
  vec2 uv = cl.xy / cl.w * 0.5 + 0.5;
  float e = max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0;
  if (e >= 1.0) return beside;
  float b = z - (uLSBias.y * 0.6 + 0.003 * z), texel = uLSInfo[k].z;
  float wide = 0.5 * uLSProj[k][0][0] * uLSBias.w;
  float search = clamp(wide * (z - nf.x) / (z * nf.x), 2.0 * texel, 0.06);
  float sum = 0.0, count = 0.0;
  for (int i = 0; i < LOOK; i++) {
    float d = lampMetres(k, uv + point(i, LOOK) * search * (i < 4 ? 0.12 : 1.0)); // (what lies close on it first: a lock of hair on a temple is less than the search's first step)
    if (d < b) {
      sum += d;
      count += 1.0;
    }
  }
  float lit = 1.0;
  if (count > 0.5) {
    float held = sum / count;
    float r = clamp(wide * (z - held) / (z * held), 1.6 * texel, 0.06);
    lit = 0.0;
    for (int i = 0; i < TAPS; i++) lit += step(b, lampMetres(k, uv + point(i, TAPS) * r));
    lit /= float(TAPS);
  }
  if (lit > 0.0) {
    vec3 to = (inverse(uLSView[k]) * vec4(0.0, 0.0, 0.0, 1.0)).xyz - wp; // (where it burns)
    float far = length(to);
    lit *= touch(p, n, mat3(uView) * to / far, far * 0.5);
  }
  if (beside < 0.5) return lit * (1.0 - smoothstep(0.7, 0.98, 2.0 * length(uv - 0.5))); // (round, and its edge soft)
  return mix(1.0, lit, (1.0 - smoothstep(0.9, 0.99, e)) * uLSBias.x);
}

float sunIn(sampler2D map, vec3 c, float bias, float across, float texel) {
  float b = c.z - bias, most = uSun.w * 7.0 / across; // (what stands seven metres off throws the softest)
  float sum = 0.0, count = 0.0;
  for (int i = 0; i < LOOK; i++) {
    float d = textureLod(map, c.xy + point(i, LOOK) * most * (i < 4 ? 0.12 : 1.0), 0.0).r;
    if (d < b) {
      sum += d;
      count += 1.0;
    }
  }
  if (count < 0.5) return 1.0;
  float r = clamp((c.z - sum / count) * uSun.z * uSun.w / across, 1.4 * texel, most);
  float lit = 0.0;
  for (int i = 0; i < TAPS; i++) lit += step(b, textureLod(map, c.xy + point(i, TAPS) * r, 0.0).r);
  return lit / float(TAPS);
}

float inMap(vec3 c, float from) {
  if (c.z <= 0.0 || c.z >= 1.0) return 0.0;
  vec2 e = abs(c.xy * 2.0 - 1.0);
  return 1.0 - smoothstep(from, 0.98, max(e.x, e.y));
}

float sunLit(vec3 wp, vec3 wn, vec3 p, vec3 n) {
  if (uShadow.x <= 0.0) return 1.0;
  float slope = 1.0 + 2.0 * (1.0 - max(dot(wn, uLightDir), 0.0));
  vec3 c = (uShadowMat * vec4(wp + wn * uShadow.w * slope, 1.0)).xyz;
  float weight = inMap(c, 0.8);
  float near = weight > 0.0 ? sunIn(uSunMap, c, uShadow.z * slope, uSun.x, 1.0 / float(textureSize(uSunMap, 0).x)) : 1.0;
  if (weight < 1.0) {
    vec3 f = (uShadowFarMat * vec4(wp + wn * uShadowFar.w * slope, 1.0)).xyz;
    float there = inMap(f, 0.9);
    near = mix(there > 0.0 ? mix(1.0, sunIn(uSunFarMap, f, uShadowFar.z * slope, uSun.y, 1.0 / float(textureSize(uSunFarMap, 0).x)), there) : 1.0, near, weight);
  }
  if (near > 0.0) near *= touch(p, n, mat3(uView) * uLightDir, 1.0);
  return near;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 p = viewAt(uv);
  if (-p.z > 150.0) {
    gl_FragColor = vec4(1.0);
    return;
  }
  ivec2 cell = ivec2(gl_FragCoord.xy);
  float own = float(((cell.x & 3) * 5 + (cell.y & 3) * 11) & 15); // (each of a block of four by four once)
  turn = 6.2831853 * own / 16.0;
  start = (float((int(own) * 7) & 15) + 0.5) / 16.0;
  vec3 n = texture(tFacing, uv).xyz;
  vec3 wp = (uCamWorld * vec4(p, 1.0)).xyz, wn = mat3(uCamWorld) * n;
  gl_FragColor = vec4(lampLit(0, wp, wn, p, n) * hooded(0, wp), lampLit(1, wp, wn, p, n) * hooded(1, wp), lampLit(2, wp, wn, p, n) * hooded(2, wp), sunLit(wp, wn, p, n));
}
`;
