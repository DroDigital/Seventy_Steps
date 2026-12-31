import { PUDDLE } from '../../data/rainTuning';
import { RAIN_RINGS_GLSL } from './puddle';

/** Wet-ground SSR. Alpha 0.92..1 carries reflectivity through the world pass. Work in
 * view metres, refine the first depth crossing and fade unreliable hits into the base material. */
export const WET_REFLECT_GLSL = /* glsl */ `
uniform vec4 uWetMirror; // strength, reach, thickness, the wind's ripple
uniform float uRain; // how hard it is raining
${RAIN_RINGS_GLSL}

// Signed distance behind the visible surface. Sky counts as open space.
float reflectedDepth(vec3 q, out vec2 s) {
  vec4 c = uProj * vec4(q, 1.0);
  s = c.xy / max(c.w, 0.0001) * 0.5 + 0.5;
  float d = texture(tDepth, s).r;
  return d >= 0.99999 ? -1e4 : contactView(s, d).z - q.z;
}

// What a wet floor at p shows: the picture it mirrors, and how much of it. In \`way\`, how the light it shows comes to it; in \`reach\`, from how far; in \`cosV\`, how steeply it is looked on.
vec4 wetReflect(vec3 p, vec3 face, float shine, float jitter, out vec3 way, out float reach, out float cosV) {
  way = vec3(0.0);
  reach = ${PUDDLE.mirror.far.toFixed(1)};
  cosV = 1.0;
  if (uWetMirror.x <= 0.0 || shine <= 0.01) return vec4(0.0);
  vec3 wp = (uCamWorld * vec4(p, 1.0)).xyz;
  vec2 rip = vec2(sin(wp.x * 7.0 + uTime * 5.0) + sin(wp.z * 9.0 - uTime * 4.0), cos(wp.z * 6.0 + uTime * 4.5) + cos(wp.x * 8.0 - uTime * 3.5)) * uWetMirror.w;
  float sheet = smoothstep(0.55, 0.9, shine);
  if (uRain > 0.01 && sheet > 0.0) { // 2026-12-31: what stands over a puddle is broken by the very rings that open in it, and by nothing where the ground is only wet
    float s2 = 0.0;
    rip += rainRings(wp.xz, -p.z / (0.5 * uRes.y * uProj[1][1]) / max(dot(normalize(-p), mat3(uView) * vec3(0.0, 1.0, 0.0)), 0.15), uRain, s2) * sheet;
  }
  vec3 up = mat3(uView) * vec3(0.0, 1.0, 0.0);
  // A discontinuity at the edge of a puddle must not tip the reflection onto its side.
  vec3 normal = mix(up, face, smoothstep(0.78, 0.98, dot(face, up)));
  vec3 n = normalize(normal + mat3(uView) * vec3(-rip.x, 0.0, -rip.y));
  vec3 v = normalize(p);
  cosV = clamp(dot(-v, n), 0.0, 1.0);
  if (cosV <= 0.01) return vec4(0.0);
  vec3 r = reflect(v, n);
  way = r;
  float fres = 0.15 + 0.85 * pow(1.0 - cosV, 4.0);
  p += n * (0.025 - 0.002 * p.z);
  float lo = 0.0;
  for (int i = 1; i <= 18; i++) {
    float f = min((float(i) - 0.5 + jitter) / 17.5, 1.0);
    float hi = uWetMirror.y * f * f;
    vec3 q = p + r * hi;
    if (q.z >= -0.05) break;
    vec2 s;
    float gap = reflectedDepth(q, s);
    if (any(lessThanEqual(s, vec2(0.0))) || any(greaterThanEqual(s, vec2(1.0)))) break;
    if (gap < 0.0) {
      lo = hi;
      continue;
    }
    // A long step can overrun a thin post. Bisect before testing the thickness,
    // keeping the UV and depth on the occluded side of the bracket.
    for (int j = 0; j < 5; j++) {
      float mid = 0.5 * (hi + lo);
      vec2 m;
      float delta = reflectedDepth(p + r * mid, m);
      if (delta < 0.0) lo = mid;
      else { hi = mid; s = m; gap = delta; }
    }
    vec2 edge = smoothstep(vec2(0.0), vec2(0.08), min(s, 1.0 - s));
    float fade = edge.x * edge.y * (1.0 - smoothstep(0.45, 1.0, hi / uWetMirror.y));
    fade *= smoothstep(0.02, 0.14, hi) * (1.0 - smoothstep(0.2 * uWetMirror.z, uWetMirror.z, gap));
    reach = mix(reach, hi, fade);
    return vec4(toneMap(texture(tScene, s).rgb), uWetMirror.x * clamp(shine, 0.0, 1.0) * fres * fade);
  }
  return vec4(0.0);
}
`;
