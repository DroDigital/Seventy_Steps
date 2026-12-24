/**
 * The whirl in the hollow of Azathoth (docs/creature_models/azathoth.md, Phase 20d; `SKIN_WHIRL`, set by render/models/modelBatch.ts for a model
 * whose meta says `whirl`): what stands in a hollow of a body's own skin. One bone, which carries no skin, says all of it: its turn against the bone
 * it hangs on is how much further round the whirl has gone than it goes of itself, and its three swells (shaders/skin.ts `SKIN_SCALES`) are its light (0 none, 0.2 as he sleeps, 1
 * as it looks out, 2 all of it) and how wide it is open (1 as it lies).
 *
 * Two depths of three arms, the lower one narrower and slower as the eye goes in, "that last amorphous blight of nethermost confusion": near black
 * between them, a dead violet along them, and far down, very small, white. What light comes out of it lies on the skin about it. No eye is in it.
 * And, on the whole of the skin it lies in, what edges a wet black body between its blows: a little of the sky that stands behind it.
 */

import { SKIN_HEADER } from './skinRow';

/** How fast it goes round of itself, in radians a second (tools/creatures/creatures/azathoth_seethe.py `TURNS`): no clip need close on it. */
export const WHIRL_TURNS = Math.PI / 6;
/** And the small cold light that goes round him, from dancer to dancer. */
const KEEPS = 0.6; // the share of a light that falls on him which he gives back
const COLD_TURNS = '0.21';

/** Within shaders/skin.ts's own: its bone's row read once a vertex. */
export const WHIRL_VERT_HEAD = /* glsl */ `
#ifdef SKIN_WHIRL
uniform vec4 uWhirl; // its bone, the bone that hangs on, how wide it is
uniform vec3 uWhirlAt; // the bottom of the hollow at rest
uniform vec3 uWhirlAxis; // which way it looks
flat varying vec4 vWhirl; // its light, how wide open, how far round, and the size of the body
flat varying vec3 vWhirlAt; // where it is in the world
flat varying vec3 vWhirlOut; // and which way it looks there
#endif
`;
export const WHIRL_VERT = /* glsl */ `
#ifdef SKIN_WHIRL
  {
    int wx = ${SKIN_HEADER} + int(uWhirl.x + 0.5) * SKIN_STEP, ux = ${SKIN_HEADER} + int(uWhirl.y + 0.5) * SKIN_STEP;
    vec4 wq = texelFetch(uBones, ivec2(wx, row), 0), uq = texelFetch(uBones, ivec2(ux, row), 0), wt = texelFetch(uBones, ivec2(wx + 1, row), 0);
    vec4 own4 = vec4(uq.w * wq.xyz - wq.w * uq.xyz - cross(uq.xyz, wq.xyz), dot(uq, wq)); // its turn against what it hangs on
    vWhirl = vec4(texelFetch(uBones, ivec2(wx + 2, row), 0).xy, 2.0 * atan(dot(own4.xyz, uWhirlAxis), own4.w) + mod(uTime * ${WHIRL_TURNS.toFixed(6)}, 6.283185), wt.w);
    vWhirlAt = wt.w * skinTurn(wq, uWhirlAt) + wt.xyz + place.xyz;
    vWhirlOut = skinTurn(wq, uWhirlAxis);
  }
#endif
`;

export const WHIRL_FRAG_HEAD = /* glsl */ `
#ifdef SKIN_WHIRL
uniform vec4 uWhirl;
uniform vec3 uWhirlAt;
uniform vec3 uWhirlAxis;
uniform vec3 uWhirlAcross;
flat varying vec4 vWhirl;
flat varying vec3 vWhirlAt;
flat varying vec3 vWhirlOut;
float whirlHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float whirlNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(whirlHash(i), whirlHash(i + vec2(1.0, 0.0)), f.x), mix(whirlHash(i + vec2(0.0, 1.0)), whirlHash(i + 1.0), f.x), f.y);
}
/** Three arms at \`d\` (-1..1 across), gone round by \`turn\`, wound \`wound\` times: how far this is of an arm, and of the cloud in it. */
vec2 whirlArms(vec2 d, float turn, float wound, float seed) {
  float r = max(length(d), 0.02);
  float a = atan(d.y, d.x) - turn + wound * log(r);
  vec2 q = vec2(cos(a), sin(a)) * (0.6 + r); // (turned with it, so that its cloud goes round too)
  float cloud = whirlNoise(q * 3.3 + seed) * 0.62 + whirlNoise(q * 8.1 + seed * 3.0) * 0.38;
  return vec2(pow(0.5 + 0.5 * cos(3.0 * a + 2.2 * (cloud - 0.5)), 1.6), cloud);
}
#endif
`;
/** After the lit colour is made and what a skin has laid on it. */
export const WHIRL_FRAG = /* glsl */ `
#ifdef SKIN_WHIRL
  {
    vec3 off = vRest - uWhirlAt;
    vec3 high = cross(uWhirlAxis, uWhirlAcross);
    vec2 d = vec2(dot(off, uWhirlAcross), dot(off, high)) / (uWhirl.z * max(vWhirl.y, 0.05));
    float up = dot(off, uWhirlAxis) / uWhirl.z;
    float shown = clamp(vWhirl.x, 0.0, 2.0), look = min(shown, 1.0), all_ = max(shown - 1.0, 0.0);
    float r = length(d);
    // it lies in the hollow and is lost among the lobes: ragged, and only on what looks the way it looks
    float ragged = 0.22 * (whirlNoise(d * 5.0 + 3.0) - 0.5);
    float in_ = smoothstep(1.02, 0.66, r + ragged) * smoothstep(-0.9, -0.3, up) * smoothstep(1.1, 0.7, up) * smoothstep(0.02, 0.10, vWhirl.y);
    vec3 toIt = vWhirlAt - vWorld;
    float far = length(toIt);
    // a black that is no colour, and that keeps some of what falls on it
    col = mix(mix(vec3(dot(col, vec3(0.30, 0.59, 0.11))), col, 0.5) * ${KEEPS.toFixed(2)}, col, in_);
    if (in_ > 0.0) {
      vec3 view = toEye; // (what is deeper in slides under what is over it as the eye moves)
      vec3 out_ = normalize(vWhirlOut);
      vec2 slide = vec2(dot(view, normalize(cross(vec3(0.0, 1.0, 0.0), out_))), dot(view, normalize(cross(out_, cross(vec3(0.0, 1.0, 0.0), out_)))));
      vec2 deep = d + slide * 0.16;
      vec2 a = whirlArms(d, vWhirl.z, 1.9, 1.0), b = whirlArms(deep * 1.5, vWhirl.z * 1.0 + 0.7, 2.6, 7.0);
      float heart = exp(-dot(deep, deep) * 9.0);
      float arm = a.x * smoothstep(0.05, 0.32, r) * (0.35 + 0.65 * a.y), under = b.x * smoothstep(1.0, 0.25, r) * (0.3 + 0.7 * b.y);
      vec3 night = vec3(0.012, 0.010, 0.017), violet = vec3(0.17, 0.12, 0.23), ash = vec3(0.36, 0.34, 0.38), pale = vec3(0.80, 0.79, 0.68);
      float lamp = 0.35 * min(look * 5.0, 1.0) + 1.0 * look + 0.55 * all_;
      vec3 w = night + violet * (0.75 * under + 0.55 * arm) * lamp;
      w += ash * (0.55 * arm * a.y + 0.30 * heart) * lamp * (0.35 + 0.65 * look);
      w += pale * (heart * (0.10 + 0.75 * look + 0.65 * all_) + all_ * (0.55 * arm + 0.40 * under + 0.35 * smoothstep(0.85, 0.0, r))) * step(0.03, look);
      vec2 cell = vec2(atan(deep.y, deep.x) - vWhirl.z + 2.6 * log(max(length(deep), 0.02)), log(max(length(deep), 0.02)) * 3.0) * vec2(6.3662, 5.0); // very small, and white
      cell.x = mod(cell.x, 40.0);
      float h = whirlHash(floor(cell) + 5.0);
      w += vec3(0.80, 0.80, 0.86) * step(0.90, h) * smoothstep(0.34, 0.12, length(fract(cell) - 0.5)) * (0.55 + 0.45 * sin(uTime * 3.0 + h * 80.0)) * min(lamp, 1.2) * smoothstep(0.08, 0.2, length(deep));
      col = mix(col, floor(w * 40.0 + 0.5) / 40.0, in_);
    }
    // he is wet, and the sky stands behind him: his edges and the brows of his folds take a thin light of it, and a small cold one goes round him
    float graze = pow(1.0 - max(dot(n, toEye), 0.0), 2.2), brow = smoothstep(0.15, 0.95, n.y);
    vec2 about = normalize(vWorld.xz - vWhirlAt.xz + 1e-3);
    float goes = pow(0.5 + 0.5 * dot(about, vec2(sin(uTime * ${COLD_TURNS}), cos(uTime * ${COLD_TURNS}))), 5.0);
    float slick = clamp(dot(tex, vec3(1.7)), 0.15, 1.3) * (1.0 - in_);
    vec3 sky = uFogColor * min(1.0, 0.09 / max(dot(uFogColor, vec3(0.333)), 1e-3)); // (his own court's dark at most: under a bright mist it made him pale)
    col += sky * (0.55 * graze + 0.22 * brow) * slick + vec3(0.115, 0.125, 0.165) * (0.75 * graze + 0.30 * brow) * goes * slick;
    // and its light lies on what is about it, as far as it gets out
    float face = max(dot(n, toIt / max(far, 0.01)), 0.0) * 0.8 + 0.2;
    float reach = 1.0 / (1.0 + far * far / (vWhirl.w * vWhirl.w * uWhirl.z * uWhirl.z * 1.1));
    col += (tex + 0.05) * vec3(0.95, 0.93, 0.84) * face * reach * (1.0 - in_) * (0.20 * look + 1.10 * all_);
  }
#endif
`;
