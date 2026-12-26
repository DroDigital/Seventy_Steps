/**
 * Where a lamp's light does not reach (round 35; render/lampShadows.ts draws the maps): the lamp's share of the light at a point, from the depth map of the nearest few lamps. Pure GLSL.
 */

export const LAMP_SHADOW_GLSL = /* glsl */ `
uniform sampler2D uLSMap[3]; // the lamps' depth maps (lampShadows.ts; round 35), how each is looked through...
uniform mat4 uLSView[3];
uniform mat4 uLSProj[3];
uniform vec4 uLSInfo[3]; // ...near, far, a texel, and how far its shadow has come in
uniform vec4 uLSBias; // strength, bias (metres), offset along the normal (metres)

float lampDepth(int k, vec2 uv) {
  vec2 nf = uLSInfo[k].xy;
  float d = 1.0;
  if (k == 0) d = texture(uLSMap[0], uv).r;
  else if (k == 1) d = texture(uLSMap[1], uv).r;
  else d = texture(uLSMap[2], uv).r;
  return nf.x * nf.y / (nf.y - d * (nf.y - nf.x));
}

float lampTap(int k, vec2 uv, float b) {
  return step(b, lampDepth(k, uv));
}

#ifdef FILM
// How much of the light passes at a place between four of the map's points: what is a stair of them, looked at closely, is a line.
float lampBetween(int k, vec2 uv, float b) {
  vec2 at = uv / uLSInfo[k].z - 0.5;
  vec2 f = fract(at);
  vec2 lo = (floor(at) + 0.5) * uLSInfo[k].z;
  float t = uLSInfo[k].z;
  vec4 lit = vec4(lampTap(k, lo, b), lampTap(k, lo + vec2(t, 0.0), b), lampTap(k, lo + vec2(0.0, t), b), lampTap(k, lo + vec2(t), b));
  return mix(mix(lit.x, lit.y, f.x), mix(lit.z, lit.w, f.x), f.y);
}

// 2026-12-25: a film's lamps have a breadth (uLSBias.w, metres): a shadow is sharp where a thing stands on what it darkens and softer the
// further it falls. What stands between is looked for over the lamp's breadth, then the shadow over as much as that throws; the points are
// turned a different way at every pixel, and the print's grain (shaders/filmFinish.ts) takes what is left of them.
float lampSoft(int k, vec2 uv, float z, float b) {
  float turn = 6.2832 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float wide = 0.5 * uLSProj[k][0][0] * uLSBias.w;
  float near = uLSInfo[k].x;
  float search = clamp(wide * (z - near) / (z * near), 2.0 * uLSInfo[k].z, 0.045);
  float sum = 0.0, count = 0.0;
  for (int i = 0; i < 5; i++) { // what lies close on it first, within a texel or two: a lock of hair on a temple is less than the search's first step
    float d = lampDepth(k, uv + (i == 0 ? vec2(0.0) : 1.6 * uLSInfo[k].z * vec2(cos(turn + float(i) * 1.5708), sin(turn + float(i) * 1.5708))));
    if (d < b) {
      sum += d;
      count += 1.0;
    }
  }
  for (int i = 0; i < 22; i++) { // (few of them would miss a hat's brim at one pixel and find it at the next)
    float a = turn + float(i) * 2.399963, r = sqrt((float(i) + 0.5) / 22.0) * search;
    float d = lampDepth(k, uv + r * vec2(cos(a), sin(a)));
    if (d < b) {
      sum += d;
      count += 1.0;
    }
  }
  if (count < 0.5) return 1.0;
  if (count > 26.5) return 0.0; // (all of it is behind something)
  float held = sum / count;
  float r = clamp(wide * (z - held) / (z * held), 1.8 * uLSInfo[k].z, 0.05);
  float lit = 0.0;
  if (r < 6.0 * uLSInfo[k].z) {
    for (int i = 0; i < 16; i++) {
      float a = float(i) * 2.399963; // (the same for every pixel: these are smooth of themselves)
      lit += lampBetween(k, uv + sqrt((float(i) + 0.5) / 16.0) * r * vec2(cos(a), sin(a)), b);
    }
    return smoothstep(0.0, 1.0, lit / 16.0);
  }
  for (int i = 0; i < 28; i++) {
    float a = turn + float(i) * 2.399963;
    lit += lampTap(k, uv + sqrt((float(i) + 0.5) / 28.0) * r * vec2(cos(a), sin(a)), b);
  }
  return lit / 28.0;
}
#endif

// The share of lamp map k's light that reaches wp (surface normal n): 1 in the open, less behind something solid; the same eight taps at every pixel.
float lampShadowOf(int k, vec3 wp, vec3 n) {
  vec4 lp = uLSView[k] * vec4(wp + n * uLSBias.z, 1.0);
  float z = -lp.z;
  vec2 nf = uLSInfo[k].xy;
  if (z <= nf.x || z >= nf.y) return 1.0;
  vec4 cl = uLSProj[k] * lp;
  vec2 uv = cl.xy / cl.w * 0.5 + 0.5;
  float e = max(abs(uv.x - 0.5), abs(uv.y - 0.5)) * 2.0;
  if (e >= 1.0) return 1.0;
  float b = z - (uLSBias.y + 0.012 * z);
#ifdef FILM
  if (uLSBias.w > 0.0) return mix(1.0, mix(1.0, lampSoft(k, uv, z, z - (uLSBias.y + 0.004 * z)), 1.0 - smoothstep(0.9, 0.99, e)), uLSBias.x * uLSInfo[k].w);
#endif
  vec2 t = vec2(uLSInfo[k].z) * 1.4;
  float lit = lampTap(k, uv + t * vec2(-0.9, -0.3), b) + lampTap(k, uv + t * vec2(-0.3, -0.9), b) + lampTap(k, uv + t * vec2(0.3, -0.9), b) + lampTap(k, uv + t * vec2(0.9, -0.3), b)
            + lampTap(k, uv + t * vec2(0.9, 0.3), b) + lampTap(k, uv + t * vec2(0.3, 0.9), b) + lampTap(k, uv + t * vec2(-0.3, 0.9), b) + lampTap(k, uv + t * vec2(-0.9, 0.3), b);
  float share = mix(1.0, lit * 0.125, 1.0 - smoothstep(0.72, 0.98, e));
  return mix(1.0, share, uLSBias.x * uLSInfo[k].w);
}
`;
