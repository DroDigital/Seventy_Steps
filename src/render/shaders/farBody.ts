/**
 * A far body's shader (2026-12-31; docs/HORIZON.md; render/skyline.ts draws it). It is solid, and lit as what it is made of would be: by the
 * light that rakes across its realm (render/far/farKey.ts), where nothing of its far land stands in it (render/far/farShadow.ts) and no cloud goes over; along its edge by the moon behind it; by the sky, as much of it as its
 * hollows see (baked: tools/far); with the grain of its matter in its face, its snow, its windows with the life of the near ones, and the moon
 * thrown back off what is wet. What was sculpted in the Studio wears its own picture in place of a matter's tone and grain. Then the air between is laid over it as the sky's own light (shaders/skylineFar.ts), and the low mist it rises out of.
 * A great one is jointed: its vertices go with two bones each (render/far/farPose.ts). Colours are display sRGB, as everything. Render only.
 */

import { FAR, MATTER } from '../../data/farLooks';
import { PANE_GLSL } from '../paneLife';
import { FAR_PLACE_GLSL } from './farPlace';
import { GLOBE_RAMP } from './globes';
import { FAR_AIR_GLSL, FAR_AIR_UNIFORMS, FAR_NOISE_GLSL } from './skylineFar';

const F = (n: number, d = 3): string => n.toFixed(d);
const id = (m: (typeof MATTER)[number]): string => MATTER.indexOf(m).toFixed(1);

/** The most joints a body has. */
export const FAR_JOINTS = 40;

const SKIN = /* glsl */ `
attribute vec4 aPlace; // across its box each way, and how open it lies
uniform vec3 uBoxLo;
uniform vec3 uBoxSize;
#ifdef JOINTED
attribute vec4 aJoints; // two bones, their two weights
uniform mat4 uBones[${FAR_JOINTS}];
mat4 jointed() { return uBones[int(aJoints.x + 0.5)] * (aJoints.z / 255.0) + uBones[int(aJoints.y + 0.5)] * (aJoints.w / 255.0); }
#endif
vec3 bodyPoint() { return uBoxLo + aPlace.xyz * uBoxSize; }
`;

/** The moon's look at it (render/far/farShadow.ts): where it truly stands, nothing eased. */
export const FAR_CAST_VERT = /* glsl */ `
${SKIN}
void main() {
  vec4 p = vec4(bodyPoint(), 1.0);
#ifdef JOINTED
  p = jointed() * p;
#endif
  gl_Position = projectionMatrix * modelViewMatrix * p;
}`;
export const FAR_CAST_FRAG = 'void main() { gl_FragColor = vec4(1.0); }';

export const FAR_BODY_VERT = /* glsl */ `
${SKIN}
attribute vec4 aTurn; // its normal, and how far it is covered
attribute vec4 aMatter; // what it is made of, its tint, how many of its windows are lit, its seed
uniform mat4 uFarShadowMat;
uniform float uFoot; // the height of the ground it stands on
varying vec3 vRest; // where it is in the body's own frame, unmoved: what its grain and its windows keep to
varying vec3 vRestN;
varying vec3 vN;
varying vec3 vView; // from the eye toward it, as it is drawn
varying vec3 vShade; // where the moon's map is read
varying vec4 vOpen; // how open, how covered, its height over its realm's ground, metres off
varying vec3 vAt; // where it truly stands
flat varying vec4 vMatter;
#ifdef PAINTED
attribute vec2 aPage;
varying vec2 vPage;
uniform float uWink;
uniform vec3 uLoose; // metres what hangs loosest goes, waves to a metre, and radians a second they run aft at
// what is loose on it (a painted body's aMatter.y: a sail's belly, a streamer's end, weed, a hem) goes with the air, in waves that run down it
vec3 loosened(vec3 at, float free) {
  vec3 q = at * uLoose.y;
  float t = uWink * uLoose.z;
  float run = q.z + 0.55 * q.y + 0.4 * q.x;
  vec3 go = vec3(sin(run + t) + 0.45 * sin(2.3 * run + 1.7 * t + 1.0), 0.32 * sin(1.3 * run + 1.2 * t + 2.0), 0.75 * sin(1.1 * q.x + 0.7 * q.y + 0.83 * t + 4.0) + 0.3 * sin(2.1 * q.x - 1.4 * q.y + 1.9 * t));
  return at + go * uLoose.x * free;
}
#endif
${FAR_PLACE_GLSL}
void main() {
  vec4 p = vec4(bodyPoint(), 1.0);
  vRest = p.xyz;
#ifdef PAINTED
  vPage = aPage;
  p.xyz = loosened(p.xyz, aMatter.y / 255.0);
#endif
  vRestN = aTurn.xyz;
  vec3 n = aTurn.xyz;
#ifdef JOINTED
  mat4 j = jointed();
  p = j * p;
  n = mat3(j) * n;
#endif
  vec4 world = modelMatrix * p;
  vN = normalize(transpose(inverse(mat3(modelMatrix))) * n);
  vAt = world.xyz;
  vShade = (uFarShadowMat * vec4(world.xyz + vN * 3.0, 1.0)).xyz;
  vMatter = aMatter;
  float over = world.y - uFoot;
  world = farPlace(world);
  vView = world.xyz - cameraPosition;
  vOpen = vec4(aPlace.w, aTurn.w, over, length(vView.xz));
  gl_Position = farClip(world);
}`;

export const FAR_BODY_FRAG = /* glsl */ `
uniform vec3 uKey; // where the light that rakes across it stands (render/far/farKey.ts)
uniform vec3 uLightColor; uniform float uMoonRound; uniform vec3 uMoonRef;
uniform vec4 uTones[${MATTER.length}]; // each matter's colour and its sheen, in this realm (data/farLooks.ts)
uniform vec4 uMist; // the low mist it stands in: how thick, metres it rises, and how far the wind has carried it (x, z)
uniform float uAlpha; uniform vec2 uHandoff; uniform float uWink; uniform float uNerves;
uniform vec3 uGlow; // its windows' light
uniform float uLit; // × the windows it was made with
uniform float uKindle; // how bright what shines of itself is now (a lamp, an eye, a fire)
uniform float uClear; // the share of the air it is seen through (1: all of it)
uniform float uStark; // 0..1: seen only as the lightning shows it
uniform float uLight; // × all the light on it: what was sculpted in the Studio is as dark as its picture
uniform vec2 uRim; // how much of what shines in the sky behind it lies along its edge, and how much goes through it
uniform float uShine; // × the light on it (a ship out of a dream has more of the moon than there is)
uniform vec2 uRoof; // metres over its realm's foot between which it goes up into the murk (0, 0: it does not)
uniform float uClipY; // a mirror's water: nothing under it is in its picture
uniform sampler2DShadow uFarShadowMap;
uniform vec2 uFarShadow; // how far the moon's map has come over it (0..1), and that map's texel
varying vec3 vRest; varying vec3 vRestN; varying vec3 vN; varying vec3 vView; varying vec3 vShade; varying vec4 vOpen; varying vec3 vAt;
flat varying vec4 vMatter;
#ifdef PAINTED
uniform sampler2D uPage; // the picture it wears
varying vec2 vPage;
#endif
${FAR_AIR_UNIFORMS}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${PANE_GLSL}
${FAR_NOISE_GLSL}
#ifdef FILM
${GLOBE_RAMP}
#endif
${FAR_AIR_GLSL}
// the moon's map, five looks about a texel wide
float moonlit() {
  if (uFarShadow.x < 0.004 || any(lessThan(vShade, vec3(0.0))) || any(greaterThan(vShade, vec3(1.0)))) return 1.0;
  float t = uFarShadow.y * 1.2;
  float s = texture(uFarShadowMap, vShade) * 2.0;
  s += texture(uFarShadowMap, vShade + vec3(t, t * 0.4, 0.0)) + texture(uFarShadowMap, vShade + vec3(-t * 0.4, t, 0.0));
  s += texture(uFarShadowMap, vShade + vec3(-t, -t * 0.4, 0.0)) + texture(uFarShadowMap, vShade + vec3(t * 0.4, -t, 0.0));
  return mix(1.0, s / 6.0, uFarShadow.x);
}
// a face roughened by a height h (metres) laid on it: its normal leans as the height climbs across the screen
vec3 roughened(vec3 n, vec3 p, float h) {
  vec3 px = dFdx(p);
  vec3 py = dFdy(p);
  vec3 a = cross(py, n);
  vec3 b = cross(n, px);
  float d = dot(px, a);
  vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b);
  return normalize(abs(d) * n - g);
}
void main() {
  if (vAt.y < uClipY) discard;
  int k = int(vMatter.x + 0.5);
  vec4 tone = uTones[k];
  vec3 v = normalize(vView);
  vec3 n = normalize(vN);
  vec3 L = uKey;
  vec3 M = normalize(uMoonDir);
  float px = max(length(dFdx(vRest)), length(dFdy(vRest))); // metres a pixel covers of it
  float tint = vMatter.y / 127.5 - 1.0;
  vec3 col = tone.rgb * (1.0 + 0.35 * tint);
  float h = 0.0; // how its grain stands off it, metres
  float cover = vOpen.y;
  bool rough = true;
#ifdef PAINTED
  col = texture2D(uPage, vPage).rgb;
  rough = false;
  if (abs(vMatter.x - ${id('water')}) < 0.5) { // what runs off it: in threads, always going down, and torn
    float fall = 0.5 + 0.5 * fbmAA(vec3(vRest.x / 5.0, (vRest.y + uWink * 21.0) / 46.0, vRest.z / 5.0), px / 9.0);
    if (fall < 0.42) discard;
    col = tone.rgb * (0.5 + 1.1 * fall);
  }
#else
  if (vMatter.x < 0.5 || abs(vMatter.x - ${id('snow')}) < 0.5) { // rock: gullies down it, beds across it
    float gully = fbmAA(vRest / vec3(34.0, 90.0, 34.0), px / 34.0);
    float bed = fbmAA(vec3(vRest.x / 160.0, vRest.y / 13.0 + 2.0 * gully, vRest.z / 160.0), px / 13.0);
    h = gully * 16.0 + bed * 5.0;
    col *= 1.0 + 0.5 * bed + 0.35 * gully;
    cover += 0.7 * gully;
  } else if (abs(vMatter.x - ${id('wood')}) < 0.5) { // a wood: its crowns
    float crown = fbmAA(vRest / 11.0, px / 11.0);
    h = crown * 12.0;
    col *= 0.85 + 1.3 * crown;
  } else if (abs(vMatter.x - ${id('turf')}) < 0.5) {
    float lie = fbmAA(vRest / 60.0, px / 60.0);
    h = lie * 9.0;
    col *= 1.0 + 0.6 * lie;
  } else if (abs(vMatter.x - ${id('hide')}) < 0.5) { // a hide: long folds, and lumps in them
    float fold = fbmAA(vRest / vec3(9.0, 34.0, 9.0), px / 9.0);
    float lump = fbmAA(vRest / 26.0, px / 26.0);
    h = fold * 4.0 + lump * 7.0;
    col *= 1.0 + 0.7 * lump + 0.3 * fold;
  } else if (abs(vMatter.x - ${id('sand')}) < 0.5) { // sand: the long ripples the wind laid
    float lie = fbmAA(vRest / 80.0, px / 80.0);
    h = 1.4 * sin(vRest.x / 9.0 + vRest.z / 5.0 + 9.0 * lie) * (1.0 - smoothstep(4.0, 9.0, px)) + lie * 6.0;
  } else if (abs(vMatter.x - ${id('water')}) < 0.5) { // water falling: drawn out in threads, and always going down
    float fall = fbmAA(vec3(vRest.x / 7.0, (vRest.y + uWink * 26.0) / 60.0, vRest.z / 7.0), px / 7.0);
    col *= 0.9 + 1.5 * fall;
  } else if (abs(vMatter.x - ${id('glow')}) < 0.5) {
    rough = false;
  } else if (abs(vMatter.x - ${id('cloth')}) < 0.5) { // a sail: its seams, and the weather it has been in
    float worn = fbmAA(vRest / 6.0, px / 6.0);
    col *= (1.0 + 0.5 * worn) * (1.0 - 0.14 * smoothstep(0.86, 0.98, fract((vRest.x + vRest.z) / 1.7)) * (1.0 - smoothstep(0.4, 1.1, px)));
    rough = false;
  } else if (abs(vMatter.x - ${id('web')}) < 0.5) { // the skin of a wing: thin, mottled, veined
    float worn = fbmAA(vRest / 21.0, px / 21.0);
    float vein = 1.0 - smoothstep(0.0, 0.05, abs(worn - 0.04));
    col *= (1.0 + 0.8 * worn) * (1.0 - 0.35 * vein);
    rough = false;
  } else { // masonry: its courses where near enough to see, and its weathering
    float worn = fbmAA(vRest / vec3(24.0, 40.0, 24.0), px / 24.0);
    float course = smoothstep(0.75, 0.95, fract(vRest.y / 6.0)) * (1.0 - smoothstep(1.2, 3.0, px));
    col *= (1.0 + 0.55 * worn) * (1.0 - 0.3 * course);
    h = worn * 2.5;
  }
#endif
  if (rough) n = roughened(n, vAt, h);
  if (cover > 0.0) { // what lies on it: snow, or the weed and the lichen of its realm
    float lies = smoothstep(0.32, 0.62, cover);
    col = mix(col, uTones[${MATTER.indexOf('snow')}].rgb * (1.0 + 0.1 * tint), lies);
    tone.a = mix(tone.a, uTones[${MATTER.indexOf('snow')}].a, lies);
  }

  // the night on it, in the sky's own brightness (so it is always of its sky): the sky from over it, as much as its hollows see, and the moon
  vec3 sky = mix(uHorizon, uZenith, 0.45);
  float bright = luma(sky);
  float moonK = clamp(luma(uLightColor) * uMoonRound / max(luma(uMoonRef), 1e-4), 0.0, 2.5);
  vec3 hue = mix(vec3(1.0), uLightColor / max(luma(uLightColor), 1e-4), ${F(FAR.hue)});
  float facing = dot(n, L);
  float lit = max((facing + 0.12) / 1.12, 0.0);
  if (abs(vMatter.x - ${id('cloth')}) < 0.5) lit = 0.2 + 0.8 * abs(facing); // the light comes through a sail
  float shade = moonlit();
  if (abs(vMatter.x - ${id('web')}) < 0.5) { // and through a wing: from behind it, and past its own other side
    lit = 0.25 + 0.75 * abs(facing);
    shade = 0.4 + 0.6 * shade;
  }
  float cloud = mix(${F(FAR.drift.least)}, 1.0, smoothstep(0.34, 0.62, vn2((vAt.xz + vec2(${F(FAR.drift.wind[0])}, ${F(FAR.drift.wind[1])}) * uWink) / ${F(FAR.drift.size)}) * 0.7 + 0.3 * vn2((vAt.xz + vec2(${F(FAR.drift.wind[0] * 1.3)}, ${F(FAR.drift.wind[1])}) * uWink) / ${F(FAR.drift.size / 2.7)})));
  float open = vOpen.x;
  vec3 dome = mix(uSkyFog, sky, 0.5 + 0.5 * n.y) * ${F(FAR.sky)} * open * (0.65 + 0.35 * n.y);
  float across = max(dot(n, normalize(vec3(-L.x, ${F(FAR.fill.rise)}, -L.z))) * 0.75 + 0.25, 0.0); // the rest of the sky's, from over against it: shadowless, so what lies in the dark has a form too
  dome += mix(uZenith, uHorizon, 0.55) * ${F(FAR.fill.gain)} * across * across * open;
  dome += vec3(0.8, 0.85, 1.0) * uFlash * (0.25 + 0.5 * max(n.y, 0.0)) * open; // the lightning, from over it
  vec3 moon = uShine * hue * bright * ${F(FAR.moon)} * moonK * lit * shade * cloud * (0.4 + 0.6 * open);
  vec3 body = col * uLight * (dome + moon);
  float toward = max(dot(v, M), 0.0); // the moon stands behind it: its edge is silver
  float edge = pow(1.0 - clamp(-dot(n, v), 0.0, 1.0), 2.5);
  vec3 back = reflect(v, n);
  float glint = (pow(max(dot(back, M), 0.0), 12.0) + 0.6 * shade * pow(max(dot(back, L), 0.0), 16.0)) * tone.a;
  body += min(1.0, 2.0 * uLight) * hue * bright * moonK * cloud * (${F(FAR.rim)} * edge * toward * toward * open + ${F(FAR.sheen)} * glint * (0.4 + 0.6 * open));
  float most = bright * ${F(FAR.brightest)} * uShine + uFlash;
  float l = luma(body);
  float knee = most * 0.6;
  if (l > knee) body *= (knee + (most - knee) * (1.0 - exp(-(l - knee) / (most - knee)))) / l;
  body += uRim.x * mix(uHorizon, vec3(luma(uHorizon)), 0.35) * smoothstep(0.45, 0.95, 1.0 - clamp(-dot(n, v), 0.0, 1.0)) * (0.6 + 0.4 * n.y) * (0.4 + 0.6 * open);
  body += uRim.y * col * uHorizon * (0.55 + 0.45 * open);

  vec3 air = airAt(v);
  float share = airShare(vOpen.w, vOpen.z) * uClear;
  // the mist it rises out of, its top rolling
  float roll = vn2((vAt.xz + uMist.zw) / 170.0) * 0.65 + vn2((vAt.xz + uMist.zw * 1.6) / 58.0) * 0.35;
  float low = uMist.x * (1.0 - smoothstep(0.0, uMist.y * (0.45 + 1.1 * roll), vOpen.z)) * (1.0 - exp(-vOpen.w / ${F(FAR.mistAway)})); // (the nearer, the less of it lies between)
  float gone = 1.0 - (1.0 - share) * (1.0 - low);
  if (uRoof.y > 0.0) gone = max(gone, smoothstep(uRoof.x, uRoof.y, vOpen.z));
#ifdef FILM
  { // a globe of the congeries: what is behind it is seen through its middle, and toward its edge a film of oil lies on it, band within band, that runs down it and crawls; in some there is another sky
    float seed = vMatter.y / 255.0;
    float round_ = sqrt(max(1.0 - dot(n, v) * dot(n, v), 0.0)); // how far out from its middle a pixel is, as a share of its half breadth,
    float pixel = min(fwidth(round_), 1.0); // ...and how much of that one pixel is: its rim is a band of two or three of them, each as the next (by its slant alone each was of another colour, and the rim was confetti)
    round_ = clamp(round_, 0.0, max(1.0 - 0.8 * pixel, 0.0));
    float c = sqrt(1.0 - round_ * round_);
    vec3 dir = normalize(vRestN);
    float run = vn2(vec2(dir.x + dir.z * 0.6, dir.y * 1.7) * 2.1 + vec2(seed * 31.0, -uWink * 0.05)) * 0.62 + vn2(vec2(dir.z - dir.x * 0.4, dir.y * 3.1 + dir.x) * 4.3 + vec2(uWink * 0.04, seed * 13.0)) * 0.3;
    float thick = (0.42 + run + 0.3 * (0.5 - 0.5 * dir.y)) * sqrt(1.0 - (1.0 - c * c) / 1.9) * 3.4 + seed * 2.7 + uWink * 0.012;
    float fine = fwidth(thick); // rounds of the film's colours to a pixel: a band of them narrower than two pixels is not drawn, and where all are, they are one pearl
    vec3 film = mix(globeRamp(floor(thick * 15.0) / 15.0), globeRamp(thick), smoothstep(0.02, 0.045, fine));
    film = mix(film, vec3(0.45, 0.51, 0.5), smoothstep(0.045, 0.11, fine));
    float edge = pow(1.0 - c, 1.7);
    float lies = clamp(0.1 + 1.15 * edge, 0.0, 1.0);
    lies *= 1.0 - 0.6 * smoothstep(0.45, 0.6, 1.0 - c) * (1.0 - smoothstep(0.6, 0.78, 1.0 - c)); // the dark line inside the rim
    float night = luma(uHorizon) * 0.65 + luma(uZenith) * 0.35;
    vec3 shown = film * lies * night * (7.0 + 6.0 * smoothstep(-0.4, 0.9, n.y) + 7.0 * smoothstep(1.0 - max(0.025, 2.4 * pixel), 1.0 - max(0.003, pixel), round_)) * uLight;
    float hides = lies * 0.55;
    if (gl_FrontFacing && fract(seed * 17.3) < 0.42) {
      vec3 up = normalize(cross(vec3(v.z, 0.0, -v.x), v));
      vec2 q = vec2(dot(n, normalize(cross(v, up))), dot(n, up));
      float r = length(q), turn = (1.0 - r) * 2.2 + uWink * 0.03 + seed * 20.0;
      q = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * q;
      float cloud = vn2(q * 3.1 + seed * 90.0 + uWink * 0.02) * 0.65 + vn2(q * 7.7 - uWink * 0.03 + seed * 50.0) * 0.35;
      vec3 gulf = mix(vec3(0.02, 0.02, 0.04), vec3(0.5, 0.42, 0.85), smoothstep(0.45, 0.85, cloud)) + vec3(0.5, 0.75, 0.45) * 0.5 * smoothstep(0.55, 0.95, vn2(q * 2.3 + 11.0 + seed * 70.0));
      vec2 star = q * 15.0 + seed * 50.0;
      float s = hash(floor(star) + 3.0);
      gulf += vec3(3.4, 3.3, 2.9) * step(0.9, s) * smoothstep(0.34, 0.1, length(fract(star) - 0.5)) * (0.6 + 0.4 * sin(uWink * 2.0 + s * 90.0));
      float within = 1.0 - smoothstep(0.6, 0.86, r);
      shown += gulf * night * 1.5 * within;
      hides = max(hides, 0.8 * within);
    }
    shown += hue * bright * moonK * 16.0 * pow(max(dot(back, L), 0.0), 60.0) * (gl_FrontFacing ? 1.0 : 0.4); // the moon on it, and again, small and upside down, on its other side
    float keep = uAlpha * (1.0 - 0.75 * gone);
    gl_FragColor = vec4(shown * keep, hides * keep);
    return;
  }
#endif
  vec3 bank = air * (1.0 + 0.16 * moonK * roll);
  body = mix(body, mix(air, bank, low), gone);

  bool shines = abs(vMatter.x - ${id('glow')}) < 0.5;
  if (shines && uKindle <= 0.0) discard; // (a fire that is not lit)
  if (vMatter.z > 0.5 && abs(vRestN.y) < 0.4 && !shines) { // its windows, on what stands upright: a pane near by, a spark far off
    vec2 at = vec2(dot(vRest.xz, normalize(vec2(-vRestN.z, vRestN.x) + 1e-5)), vRest.y);
    vec2 size = vec2(${F(FAR.pane[0])}, ${F(FAR.pane[1])});
    size *= exp2(max(ceil(log2(px * 1.4 / size.x)), 0.0));
    vec2 q = at / size;
    vec2 cell = floor(q);
    vec2 f = fract(q);
    float pane = mix(1.0, step(0.28, f.x) * step(f.x, 0.72) * step(0.2, f.y) * step(f.y, 0.78), smoothstep(2.5, 4.5, size.x / px));
    float s = hash(cell + vMatter.w * 3.7 + 17.31);
    float on = pane * step(1.0 - uLit * vMatter.z / 255.0, hash(cell + vMatter.w * 1.9)) * smoothstep(0.0, 8.0, vOpen.z);
    if (on > 0.0) {
      on *= paneLit(s, uWink);
      on *= 1.0 - uNerves * smoothstep(0.35, 0.8, sin(uWink * (6.0 + 9.0 * s) + s * 61.0) * sin(uWink * 2.3 + s * 17.0 + 1.0)); // a failing mind: they strobe, a few at a time
      body = mix(body, uGlow * (0.75 + 0.5 * fract(s * 31.0)), on * (1.0 - ${F(FAR.windowAir)} * gone));
    }
  }
  if (shines) { // a lamp, a fire, an eye: one with a share of its time (aMatter.z) comes and goes, and one of the last seeds blinks
    float come = 1.0;
    float s = fract(vMatter.w * 0.6180340);
    if (vMatter.z > 0.5) come = smoothstep(0.0, 0.09, sin(uWink * (0.13 + 0.17 * s) + s * 40.0) + vMatter.z / 127.5 - 1.0);
    if (vMatter.w > 199.5) come *= smoothstep(0.006, 0.014, abs(fract(uWink / (7.0 + 5.0 * s)) - 0.5));
    body = mix(body, mix(air, uGlow, uKindle * (1.0 - 0.4 * gone)), come);
  }

  float a = uAlpha * (uHandoff.y > 0.0 ? smoothstep(uHandoff.x, uHandoff.y, vOpen.w) : 1.0);
  a *= mix(1.0, clamp(uFlash * 2.5, 0.0, 1.0), uStark);
  if (a < 0.004) discard;
  // what a part-faded body lets through is the air before the sky, never the stars, the moon or the cloud on it (premultiplied: the sky behind keeps 1 - whole)
  float whole = max(a, smoothstep(0.0, ${F(FAR.starCover)}, a));
  gl_FragColor = vec4(body * a + air * (whole - a), whole);
}`;
