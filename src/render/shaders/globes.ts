/**
 * A body of iridescent globes (Yog-Sothoth: docs/creature_models/yog_sothoth.md, Phase 20d; `SKIN_GLOBE`, set by render/models/modelBatch.ts for a
 * model whose meta says `globes`). Each globe is a ball on a bone of its own, and the three swells of that bone (shaders/skin.ts `SKIN_SCALES`) are
 * read here as how large it is, how much light is in it (0 dark, 1 as it is, 2 full to its film) and what stands in it (1 this place, 0 another).
 *
 * What is seen of one: a film of oil, not soap, whose colour goes by how thick it lies and how aslant it is looked through (green-black, dull rose,
 * sour yellow, and violet last), in steps; a bright rim, and in the dark clear middle this place itself, small and bent round, as it was a moment
 * ago (render/moments.ts), each globe at a moment of its own. Where two of the great pass through one another there are two films and it lies double.
 * One that has been struck is dark till others have been struck after it, and rings while the blow is fresh. Never a pure cyan or magenta (the
 * anomalies' hues), and never brighter than what lights the place, but where light has been let into it.
 *
 * The same film is on the spheres that are gates in his court (`GLOBE_ORB`, render/globeOrb.ts).
 */

import { SKIN_HEADER, SKIN_WOUNDS } from './skinRow';

/** The most bones a body of globes may have, and how many of its first are the great, which show where they pass through each other. */
export const GLOBES_MOST = 80;
export const GLOBES_GREAT = 7;

/** The film's own round of colours: what is far off wears them too (shaders/farBody.ts). */
export const GLOBE_RAMP = /* glsl */ `
/** The film's colour at a place in its round: green-black, dull rose, sour yellow, green again and last a dead violet. */
vec3 globeRamp(float x) {
  x = fract(x) * 5.0;
  vec3 a = vec3(0.10, 0.19, 0.13), b = vec3(0.56, 0.33, 0.35), c = vec3(0.64, 0.56, 0.24), d = vec3(0.27, 0.44, 0.29), e = vec3(0.37, 0.28, 0.47);
  float f = smoothstep(0.25, 0.75, fract(x));
  return x < 1.0 ? mix(a, b, f) : x < 2.0 ? mix(b, c, f) : x < 3.0 ? mix(c, d, f) : x < 4.0 ? mix(d, e, f) : mix(e, a, f);
}
`;

/** The film alone: what is a globe and no creature wears it too (shaders/surfaces.ts `SURF_FILM`). */
export const GLOBE_OIL = /* glsl */ `
float globeHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float globeNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(globeHash(i), globeHash(i + vec2(1.0, 0.0)), f.x), mix(globeHash(i + vec2(0.0, 1.0)), globeHash(i + 1.0), f.x), f.y);
}
${GLOBE_RAMP}/** The film's colour where its skin faces \`dir\` (the ball's own), looked at \`c\` (the cosine) aslant, \`layers\` of it. */
vec3 globeFilm(vec3 dir, float c, float seed, float layers, float time) {
  float run = globeNoise(vec2(dir.x + dir.z * 0.6, dir.y * 1.7) * 2.1 + vec2(seed * 7.0, -time * 0.05)) * 0.62
            + globeNoise(vec2(dir.z - dir.x * 0.4, dir.y * 3.1 + dir.x) * 4.3 + vec2(time * 0.04, seed * 3.0)) * 0.3;
  float thick = 0.42 + run + 0.22 * (0.5 - 0.5 * dir.y); // (it runs down, and lies thickest below)
  float through = sqrt(1.0 - (1.0 - c * c) / 1.9);
  float at = thick * through * 2.3 * layers + seed * 0.7 + time * 0.012;
  return globeRamp(floor(at * 15.0) / 15.0);
}
`;

/** The film, the picture in a globe, and the other place: shared by the body's and the orbs' fragment stages. */
export const GLOBE_FILM = /* glsl */ `
uniform sampler2D uMoments; // this place, small, at the last few moments (render/moments.ts)
uniform vec4 uMomentAt; // which of them is the last, how many, and one across and down
${GLOBE_OIL}/** This place as it was \`age\` moments ago, small and bent round in a globe: \`v\` its skin's facing as the eye has it. */
vec3 globeMoment(vec3 v, float age, float seed) {
  vec2 turned = fract(seed * 3.7) < 0.4 ? -v.xy : v.xy; // (some hold it upside down, as a drop does, and no two from quite the same place)
  vec2 off = (vec2(fract(seed * 5.3), fract(seed * 8.9)) - 0.5) * vec2(0.34, 0.16);
  vec2 at = clamp(0.5 + off + turned / (1.0 + max(v.z, 0.0)) * vec2(0.62, 0.72) * (0.75 + 0.4 * fract(seed * 11.3)), 0.01, 0.99);
  float k = mod(uMomentAt.x - age + 4.0 * uMomentAt.y, uMomentAt.y);
  vec2 cell = vec2(mod(k, 1.0 / uMomentAt.z), floor(k * uMomentAt.z + 0.001));
  return texture2D(uMoments, (cell + at) * uMomentAt.zw).rgb;
}
/** Another place: a gulf, and what drifts and shines in it, drawn in toward the middle. \`p\`: -1..1. */
vec3 globeElsewhere(vec2 p, float seed, float time) {
  float r = length(p), a = atan(p.y, p.x) + (1.0 - r) * 1.6 + time * 0.10;
  vec2 q = vec2(cos(a), sin(a)) * r;
  float cloud = globeNoise(q * 3.1 + seed * 9.0 + time * 0.07) * 0.65 + globeNoise(q * 7.7 - time * 0.11 + seed) * 0.35;
  vec3 col = mix(vec3(0.012, 0.014, 0.022), vec3(0.15, 0.14, 0.23), smoothstep(0.42, 0.86, cloud));
  col = mix(col, vec3(0.19, 0.25, 0.16), smoothstep(0.62, 0.95, globeNoise(q * 2.3 + 11.0 - time * 0.05 + seed)) * 0.75);
  vec2 star = q * 13.0 + seed * 5.0;
  float h = globeHash(floor(star) + 3.0);
  col += vec3(0.72, 0.74, 0.62) * step(0.86, h) * smoothstep(0.30, 0.10, length(fract(star) - 0.5)) * (0.6 + 0.4 * sin(time * 2.0 + h * 90.0));
  return col * (0.35 + 0.65 * smoothstep(0.0, 0.35, r));
}
/**
 * One globe's skin: \`dir\` its own facing, \`v\` as the eye has it, \`c\` how squarely it is seen, \`light\` how bright the light on it is, \`full\`
 * how much light is in it (0..2), \`here\` what stands in it, \`layers\` of film.
 */
vec3 globeSkin(vec3 dir, vec3 v, float c, float seed, float light, float full, float here, float layers, float time) {
  vec3 inside = globeMoment(v, 1.0 + floor(seed * 6.99), seed) * vec3(0.74, 0.80, 0.72) * 0.85;
  if (here < 0.99) inside = mix(globeElsewhere(v.xy, seed, time), inside, smoothstep(0.0, 1.0, here + (globeHash(floor(v.xy * 17.0) + seed) - 0.5) * 0.5 * (1.0 - abs(2.0 * here - 1.0))));
  float edge = pow(1.0 - c, 1.7);
  float lies = clamp(0.30 + 0.95 * edge + 0.16 * (layers - 1.0), 0.0, 1.0);
  vec3 film = globeFilm(dir, c, seed, layers, time) * (0.66 + 0.82 * min(light, 1.1));
  vec3 col = inside * (1.0 - 0.75 * lies) + film * lies;
  col += film * smoothstep(0.80, 0.97, 1.0 - c) * 0.75; // the rim
  col *= 1.0 - 0.45 * smoothstep(0.45, 0.62, 1.0 - c) * (1.0 - smoothstep(0.62, 0.80, 1.0 - c)); // and the dark line inside it
  col *= mix(0.10, 1.0, min(full, 1.0));
  if (full > 1.0) { // light let into it: from the middle out, clouded, and its film still on it at the edge till it is full
    float f = full - 1.0;
    float cloud = globeNoise(dir.xy * 2.7 + vec2(time * 0.5, seed * 9.0)) * 0.6 + globeNoise(dir.zy * 6.1 - time * 0.7) * 0.4;
    float glow = smoothstep(1.02 - f * 1.05, 1.30 - f * 0.95, c + 0.16 * (cloud - 0.5)) * smoothstep(0.0, 0.25, f);
    vec3 lamp = mix(vec3(0.50, 0.52, 0.34), vec3(0.90, 0.92, 0.80), smoothstep(0.35, 1.0, c) * (0.55 + 0.45 * f)) * (0.74 + 0.34 * cloud);
    col = mix(col * (1.0 + 0.5 * f), lamp + film * edge * 0.8, glow);
  }
  return col;
}
`;

/** The vertex stage's own (within shaders/skin.ts, after the row's reading). */
export const GLOBE_VERT_HEAD = /* glsl */ `
#ifdef SKIN_GLOBE
uniform highp sampler2D uBalls; // each bone's ball at rest: its middle, and how large (a texel a bone, 2026-12-24: as ${GLOBES_MOST} uniforms they were more than every WebGL2 device gives)
flat varying vec4 vGlobe; // how large it is, how much light is in it, what stands in it, and which bone
flat varying vec4 vGlobeAt; // its middle in the world, and how large
varying vec3 vGlobeDir;
#endif
#ifdef SKIN_ECHO
uniform float uEcho; // the part of its after-images, which are drawn by themselves (1), and it without them (0: render/models/modelBatch.ts)
#endif
`;
export const GLOBE_VERT = /* glsl */ `
#ifdef SKIN_GLOBE
  {
    int gb = int(aSkinIndex.x + 0.5);
    int gx = ${SKIN_HEADER} + gb * SKIN_STEP;
    vec4 gt = texelFetch(uBones, ivec2(gx + 1, row), 0);
    vec4 gq = texelFetch(uBones, ivec2(gx, row), 0);
    vec4 ball = texelFetch(uBalls, ivec2(gb, 0), 0);
    vGlobe = vec4(texelFetch(uBones, ivec2(gx + 2, row), 0).xyz, float(gb));
    vGlobeAt = vec4(gt.w * skinTurn(gq, ball.xyz) + gt.xyz + place.xyz, ball.w * vGlobe.x * gt.w);
    vGlobeDir = (p - ball.xyz) / ball.w;
    if (vBody.x > 0.0) for (int i = 0; i < ${SKIN_WOUNDS.most}; i++) { // struck, it rings: round and round from where the blow landed
      vec4 w = texelFetch(uBones, ivec2(${SKIN_WOUNDS.at} + i * 2, row), 0);
      if (w.w <= 0.0) continue;
      vec3 r = (w.xyz - ball.xyz) / ball.w;
      if (abs(length(r) - 1.0) > 0.35) continue;
      float round_ = acos(clamp(dot(normalize(r), vGlobeDir), -1.0, 1.0));
      wp += wn * vGlobeAt.w * 0.045 * vBody.x * sin(round_ * 9.0 - uTime * 38.0) * (1.0 - 0.2 * round_);
    }
  }
#endif
#ifdef SKIN_ECHO
  if ((abs(aPart - uEcho) < 0.5) != (SKIN_ECHO == 1)) { wp = vec3(0.0); vBody.y = 1.0; } // (the other draws this)
#endif
`;

/** The fragment stage's own, before \`main\`. */
export const GLOBE_FRAG_HEAD = /* glsl */ `
#ifdef SKIN_GLOBE
uniform highp sampler2D uBalls;
uniform float uGlobeRing; // the bone of the disc the other place stands in
flat varying vec4 vGlobe;
flat varying vec4 vGlobeAt;
varying vec3 vGlobeDir;
vec3 globeTurn(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
${GLOBE_FILM}
#endif
`;
/** A globe with no bone of its own, a prop's (`GLOBE_ORB`; uOrb: its seed, how much light is in it, what stands in it): the gates of his court. */
export const GLOBE_ORB_HEAD = /* glsl */ `
#ifdef GLOBE_ORB
uniform vec3 uOrb;
${GLOBE_FILM}
#endif
`;
export const GLOBE_ORB = /* glsl */ `
  {
    vec3 g = normalize(n);
    col = globeSkin(g, normalize((viewMatrix * vec4(g, 0.0)).xyz), clamp(dot(g, toEye), 0.0, 1.0), uOrb.x, dot(lit, vec3(0.2126, 0.7152, 0.0722)), uOrb.y, uOrb.z, 1.0, uTime);
  }
`;
/** After the lit colour is made, instead of what a skin has laid on it (shaders/skin.ts SKIN_FRAG_APPLY). */
export const GLOBE_FRAG = /* glsl */ `
  {
    float light = dot(lit, vec3(0.2126, 0.7152, 0.0722));
    int row = int(vRow + 0.5);
    if (abs(vGlobe.w - uGlobeRing) < 0.5) { // the other place, and a film round the edge of it
      vec2 p = vGlobeDir.xy;
      float r = length(p);
      col = globeElsewhere(p, 0.37, uTime);
      col = mix(col, globeRamp(atan(p.y, p.x) * 0.7 + uTime * 0.3 + r * 3.0) * 1.1, smoothstep(0.86, 0.97, r + 0.05 * (globeNoise(p * 9.0 + uTime) - 0.5)));
    } else {
      vec3 g = normalize(n);
      float c = clamp(dot(g, toEye), 0.0, 1.0);
      float seed = fract(vGlobe.w * 0.6180339887 + 0.13);
      float layers = 1.0;
      if (vGlobe.w < ${GLOBES_GREAT + 0.5} + 1.0) for (int k = 0; k < ${GLOBES_GREAT}; k++) { // within another of the great: two films
        int b = k + 1; // (the root is the first bone)
        if (abs(float(b) - vGlobe.w) < 0.5) continue;
        int x = ${SKIN_HEADER} + b * 4;
        vec4 t = texelFetch(uBones, ivec2(x + 1, row), 0);
        vec4 ball = texelFetch(uBalls, ivec2(b, 0), 0);
        vec3 at = t.w * globeTurn(texelFetch(uBones, ivec2(x, row), 0), ball.xyz) + t.xyz + texelFetch(uBones, ivec2(3, row), 0).xyz;
        float deep = 1.0 - distance(at, vWorld) / max(ball.w * texelFetch(uBones, ivec2(x + 2, row), 0).x * t.w, 0.01);
        layers += smoothstep(0.0, 0.03, deep);
      }
      layers = min(layers, 3.0);
      float full = vGlobe.y;
      vec4 own = texelFetch(uBalls, ivec2(int(vGlobe.w + 0.5), 0), 0);
      for (int i = 0; i < ${SKIN_WOUNDS.most}; i++) { // struck, it goes dark, till as many others as a body can show have been struck after it
        vec4 w = texelFetch(uBones, ivec2(${SKIN_WOUNDS.at} + i * 2, row), 0);
        if (w.w <= 0.0) continue;
        vec3 r = (w.xyz - own.xyz) / own.w;
        if (abs(length(r) - 1.0) < 0.35) full = min(full, 0.34);
      }
      vec3 v = normalize((viewMatrix * vec4(g, 0.0)).xyz);
      col = globeSkin(normalize(vGlobeDir), v, c, seed, light, min(full + 0.7 * vBody.x, 2.0), vGlobe.z, layers, uTime);
      float glint = pow(max(dot(g, normalize(normalize(toLamp) + toEye)), 0.0), 220.0) + 0.5 * pow(max(dot(g, normalize(uLightDir + toEye)), 0.0), 160.0);
      col += vec3(0.85, 0.80, 0.62) * step(0.35, glint) * min(0.25 + light, 0.8) * min(full, 1.0); // the lantern, and the moon, small and hard in it
    }
  }
`;
