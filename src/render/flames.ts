/**
 * Every flame of the game (2026-12-22): one instanced batch of upright pictures of fire that was truly simulated (render/fireBook.ts, tools/flames/sim_fire.py), at
 * every brazier, camp fire, torch, lamp and burning page. A picture is how hot the fire is along the line of sight; between two of its loop's forty-eight the
 * heat is carried along by its own motion, so the tongues climb, curl and tear off without a step at any frame rate, and it is coloured by a flame's ramp
 * (render/flameRamp.ts): what burns low is thinner and redder, what burns high paler. A wick (a candle, a lamp) has a small steady flame of its own, drawn here.
 * What is hot hides what is behind it and what is thin only lights it. The batch is drawn twice: the light of it first, and then the depth and the surface tag of
 * its body alone, so no flame cuts another's edge out, and the fog and the bloom still know how far off the fire is.
 */

import * as THREE from 'three';
import { FIRE_BOOK } from '../data/fireIndex';
import { FLAME_ATLAS } from '../data/flameAtlas';
import { FIRE_JET } from '../data/fxTuning';
import { FIRE_PAGES_UNIFORM, PAGE, type BookFire } from './fireBook';
import { FLAME_HIDES_GLSL, FLAME_RAMP_GLSL, flameRampValues, HUE_ORDER, type FlameHue } from './flameRamp';
import { NOISE_GLSL } from './shaders/common';
import { worldUniforms } from './worldMaterial';

export { FLAME_HUES, type FlameHue } from './flameRamp';

/** Which fire a flame is: one of the book's (a bed of coals' broad fire, a torch's tongue, a flask of oil going up, seen once, a jet out of a nozzle, and the same jet as it is seen by whoever it is thrown at, `front`), a jet's again but with no mouth to leave (`stream`: one begun along the way of another), a torch's tongue turned to lie back along the way a thing flies (`lick`), a hearth's fire wrapped about a burning thing (`mantle`), or a wick's small flame. */
export type FlameForm = BookFire | 'stream' | 'lick' | 'mantle' | 'wick';
const PAGES_OF: Readonly<Record<FlameForm, BookFire | null>> = { hearth: 'hearth', torch: 'torch', burst: 'burst', jet: 'jet', stream: 'jet', front: 'front', lick: 'torch', mantle: 'hearth', wick: null };
export const FORM_ORDER = Object.keys(PAGES_OF) as readonly FlameForm[];
const isForm = (...forms: FlameForm[]): string => forms.map((f) => `vForm == ${FORM_ORDER.indexOf(f)}`).join(' || ');
/** How near the line of sight a jet lies as its long side is given up for its front (the cosine between them). */
const HEAD_ON = { from: 0.76, to: 0.94 } as const;
/** The heat a flame is coloured by where it is thinnest: an ember's red. Any less was nearly black, and stood about it like soot. */
const THINNEST = 0.12;
/** How far the end of a flame that burns sideways turns up, a share of its height, unless it is said. */
const BEND = 0.3;
/** The height in metres each burns at its own pace at: a small fire flickers quicker than a great one. */
const PACED: Readonly<Record<FlameForm, number>> = { hearth: 1.1, torch: 0.6, burst: 1, jet: 4.4, stream: 4.4, front: 1.6, lick: 1.8, mantle: 3.2, wick: 0.2 };
/**
 * How quickly a flame of `form` burns that stands `full` metres tall when nothing moves it (its form's own pace where that is not said). Its clock is the world's times this, so it must be one number for as
 * long as the flame lives: it was read off the flame's height in each picture (until 2026-12-25), which wavers, and a hundredth more of a clock ten minutes on is seconds of its loop. Every
 * fire showed pages out of all order, the wilder the longer one had played.
 */
export const paceOf = (form: FlameForm, full?: number): number => (full === undefined ? 1 : Math.min(1.6, Math.max(0.75, Math.sqrt(PACED[form] / Math.max(full, 0.02)))));
const WICK = { aspect: 0.5 } as const;
/** The surface tag of a flame's body, in the picture's alpha: neither dry nor wet nor a person, but light: the post pass lays no crease or contact shadow on it, nor takes it for a thing that throws one (shaders/post.ts, contact.ts, indirect.ts; 2026-12-22: a fire was stippled dark where two of its flames met, and the wall behind a torch about its edge). A target of bytes holds it as 1, dry. */
export const FLAME_MARK = 2;

const COMMON = /* glsl */ `
#define FRONT ${FORM_ORDER.indexOf('front')}
uniform vec4 uFires[${FORM_ORDER.length}]; // its first page, how many (0: a wick), its width over its height, the share of a page it takes across
uniform vec3 uPaces[${FORM_ORDER.length}]; // how far a full step of its motion reaches (x, y: shares of a page), 1 when it goes round
`;

const VERT = /* glsl */ `
${COMMON}
attribute vec4 aFlame; // the middle of its foot, its height
attribute vec4 aBeat; // its phase, its turn (+1/-1), its hue, how hot it burns
attribute vec4 aForm; // which fire; its age in seconds (under 0: it goes round by the world's clock); how wide it is drawn (1: as it was simulated); how far it turns up where it burns sideways
attribute vec4 aAxis; // the way it burns, of length 1: up, or the way it is thrown or blown; and how quickly (paceOf: the same in every picture of it)
uniform float uFogNear;
uniform float uFogFar;
uniform float uTime;
uniform float uWind;
uniform vec2 uWindDir;
varying vec2 vAt; // across its width (-0.5..0.5) and up (0..1)
varying float vHeat;
varying float vClock;
flat varying vec4 vPages; // the page shown, the next, how far between them, its hue
flat varying int vForm;
void main() {
  int form = int(aForm.x + 0.5);
  vec4 fire = uFires[form];
  vec3 pace = uPaces[form];
  vec3 axis = aAxis.xyz;
  vec3 base = aFlame.xyz;
  float h = aFlame.w;
  vec3 toEye = cameraPosition - base;
  vec3 right = normalize(cross(axis, toEye) + vec3(1e-5, 0.0, 0.0));
  // Seen from above it leans back a little, as a body of fire would show more than its edge. (A jet lies where it hurts.)
  vec3 rise = normalize(mix(axis, cross(normalize(toEye), right), form == ${FORM_ORDER.indexOf('jet')} || form == ${FORM_ORDER.indexOf('stream')} ? 0.0 : 0.3));
  vClock = uTime * aAxis.w + aBeat.x * 37.0;
  float n = max(fire.y, 1.0);
  float at = aForm.y < 0.0 ? mod(vClock * ${FIRE_BOOK.fps.toFixed(1)}, n) : min(aForm.y * ${FIRE_BOOK.fps.toFixed(1)}, n - 1.0);
  float page = floor(at);
  vPages = vec4(fire.x + page, fire.x + (pace.z > 0.5 ? mod(page + 1.0, n) : min(page + 1.0, n - 1.0)), at - page, aBeat.z);
  vForm = form;
  float up = position.y + 0.5;
  vec3 wp = base + right * (position.x * h * fire.z * aForm.z) + rise * (up * h);
  // The wind takes it: little at the foot, most at the tip. And one that burns sideways turns up toward its end. (One that must not turn is not blown either.)
  wp.xz += uWindDir * h * up * up * clamp((uWind - 0.75) * 0.16, 0.0, 0.5) * min(1.0, aForm.w * ${(1 / BEND).toFixed(3)});
  wp.y += h * aForm.w * up * up * (1.0 - axis.y);
  if (vForm == FRONT) { // (a disc of it, turned to the eye: its middle where the others have their foot)
    right = normalize(cross(vec3(0.0, 1.0, 0.0), toEye) + vec3(1e-5, 0.0, 0.0));
    wp = base + right * (position.x * h * fire.z * aForm.z) + cross(normalize(toEye), right) * (position.y * h);
  }
  wp += normalize(toEye) * min(0.08, h * 0.12);
  vec4 mv = viewMatrix * vec4(wp, 1.0);
  gl_Position = projectionMatrix * mv;
  vAt = vec2(position.x * aBeat.y, up);
  float fog = clamp((length(mv.xyz) - uFogNear) / max(uFogFar - uFogNear, 0.001), 0.0, 1.0);
  // It thins only as the eye comes into the plume itself: a great fire still burns up close.
  vHeat = aBeat.w * (1.0 - 0.9 * fog) * smoothstep(0.08, min(1.1, h * 0.4) + 0.15, vForm == FRONT ? length(toEye) - 0.3 : length(cross(axis, toEye)));
  // A jet is a long thing from its side and a ball of fire to whoever stands in its way: each of its pictures is seen from where it is true.
  float headOn = smoothstep(${HEAD_ON.from.toFixed(2)}, ${HEAD_ON.to.toFixed(2)}, abs(dot(axis, normalize(vForm == FRONT ? toEye : toEye - axis * h * up))));
  if (${isForm('jet', 'stream')}) vHeat *= 1.0 - headOn;
  if (vForm == FRONT) vHeat *= headOn;
}
`;

const HEAT = /* glsl */ `
${NOISE_GLSL}
${COMMON}
uniform mediump sampler2DArray uPages;
varying vec2 vAt;
varying float vHeat;
varying float vClock;
flat varying vec4 vPages;
flat varying int vForm;
vec2 carried(vec2 uv, float page, vec4 fire, vec3 pace) {
  return (texture(uPages, vec3(uv, page)).gb * 255.0 - 128.0) / 127.0 * pace.xy * vec2(fire.w, 1.0);
}
float bookHeat() {
  vec4 fire = uFires[vForm];
  vec3 pace = uPaces[vForm];
  vec2 uv = vec2(0.5 + vAt.x * fire.w, vAt.y);
  float k = vPages.z;
  float heat = mix(texture(uPages, vec3(uv - carried(uv, vPages.x, fire, pace) * k, vPages.x)).r, texture(uPages, vec3(uv + carried(uv, vPages.y, fire, pace) * (1.0 - k), vPages.y)).r, k);
  // Near a great fire a page's texels are wider than the picture's: finer licks run up through it there.
  float fine = 1.0 - smoothstep(0.35, 0.9, fwidth(vAt.y) * ${PAGE.h.toFixed(1)});
  if (fine > 0.0 && heat > 0.02) {
    vec2 q = vec2(vAt.x * fire.z * 26.0, vAt.y * 15.0 - vClock * (${isForm('jet', 'stream')} ? 30.0 : 5.2));
    float lick = vnoise(q + 1.7 * vnoise(q * 0.45 + 7.0)) + 0.5 * vnoise(q * vec2(2.3, 1.7) + 19.0) - 0.75;
    heat = clamp(heat + fine * lick * 0.5 * heat * (1.15 - heat), 0.0, 1.0);
  }
  if (vForm == FRONT) return heat * (1.0 - smoothstep(0.4, 0.5, length(vec2(vAt.x, vAt.y - 0.5))));
  // Its foot is as round as what it burns on, and its smoke is not cut off by the top of the page.
  float foot = vAt.x * 2.0 * fire.z;
  heat *= smoothstep(-0.012, 0.05, vAt.y - 0.09 * foot * foot);
  if (${isForm('stream', 'lick', 'mantle')}) heat *= smoothstep(0.02, ${FIRE_JET.fades.toFixed(2)}, vAt.y); // (begun within another's body, or on the face of what burns, it comes in there)
  return heat * (1.0 - smoothstep(0.84, 1.0, vAt.y)) * (1.0 - smoothstep(0.44, 0.5, abs(vAt.x)));
}
// A wick's flame: a drop of light with a dark heart about the wick, that sways and stretches and now and then ducks.
float wickHeat() {
  float t = vClock;
  float duck = smoothstep(0.72, 0.95, vnoise(vec2(t * 0.9, 3.0)));
  float y = vAt.y * (1.04 + 0.1 * sin(t * 7.3) * sin(t * 3.1) + 0.32 * duck);
  float x = 2.0 * vAt.x - (0.13 * (vnoise(vec2(t * 2.1, 11.0)) - 0.5) + 0.06 * sin(t * 8.7) * duck) * y * y * 2.0;
  float wide = 0.98 * pow(clamp(y, 0.0, 1.0), 0.52) * pow(clamp(1.0 - y, 0.0, 1.0), 0.85);
  float body = 1.0 - smoothstep(0.45, 1.0, abs(x) / max(wide, 1e-3));
  float heart = exp(-(x * x * 26.0 + (y - 0.13) * (y - 0.13) * 130.0));
  return body * (0.5 + 0.5 * smoothstep(0.04, 0.42, y)) * (1.0 - 0.45 * heart);
}
float heatHere() {
  float heat = clamp(${isForm('wick')} ? wickHeat() : bookHeat(), 0.0, 0.995);
  return 1.0 - pow(1.0 - heat, vHeat); // (less of it is thinner, and so redder: what is kept is how much light a line through it holds)
}
${FLAME_HIDES_GLSL}
float bayer4(vec2 p) {
  ivec2 q = ivec2(mod(p, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[q.y * 4 + q.x]) + 0.5) / 16.0;
}
// Each pixel is a flame's or the world's (2026-12-23): where a flame is thin it is so many of them, dithered as all that is half there is in this picture.
// It was laid over the world as a glass is, and red over a pale sky or moonlit stone is magenta: an anomaly's hue, so every fire out of doors had an edge of pink.
bool itsOwn(float heat) { return flameHides(heat) > flameHides(1.0) * bayer4(gl_FragCoord.xy); }
`;

const LIGHT_FRAG = /* glsl */ `
${HEAT}
${FLAME_RAMP_GLSL}
void main() {
  if (vHeat <= 0.004) discard;
  float heat = heatHere();
  if (!itsOwn(heat)) discard;
  int hue = int(vPages.w + 0.5);
  vec3 lit = flameRamp(hue, max(heat, ${THINNEST.toFixed(2)})) * flameShine(heat);
  if (${isForm('wick')} && hue == 0) lit += vec3(0.02, 0.07, 0.34) * heat * (1.0 - smoothstep(0.03, 0.2, vAt.y)); // the blue at a wick's root
  gl_FragColor = vec4(lit, 0.94 * smoothstep(0.03, 0.5, heat)); // (it is marked below, and the post pass grades nothing marked)
}
`;

const SHADE_FRAG = /* glsl */ `
${HEAT}
void main() {
  if (vHeat <= 0.004 || !itsOwn(heatHere())) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, flameHides(1.0));
}
`;

const BODY_FRAG = /* glsl */ `
${HEAT}
void main() {
  if (vHeat <= 0.004 || !itsOwn(heatHere())) discard;
  gl_FragColor = vec4(0.0, 0.0, 0.0, ${FLAME_MARK.toFixed(1)});
}
`;

export interface Flames {
  /** The light of them; one of its two children, drawn before it, hides what is behind them, and the other lays their bodies' depth and surface tag. */
  readonly mesh: THREE.Mesh;
  /** Starts this frame's flames, as `eye` sees them: the farther are drawn first, or a fire across the room burned before the one at hand. */
  begin(eye?: { x: number; y: number; z: number }): void;
  /**
   * A flame `height` metres tall standing on (x, y, z), at its own beat (`phase`, 0..1), turned `mirror` (+1 or -1), `hue`, `gain` hot, of `form`; `age`: the seconds since it was lit, for one seen once;
   * `axis`: the way it burns, of length 1, where that is not up; `wide`: how wide it is drawn, 1 as it was simulated; `bend`: how far the end of one that burns sideways turns up, a share of its
   * height; `full`: how tall it stands when nothing moves it, which sets how quickly it burns (`paceOf`): never a height that wavers. False once the batch is full.
   */
  put(x: number, y: number, z: number, height: number, phase: number, mirror: number, hue: FlameHue, gain: number, form?: FlameForm, age?: number, axis?: readonly [number, number, number], wide?: number, bend?: number, full?: number): boolean;
  /** Shows this frame's flames. */
  end(): void;
}

let atlas: THREE.DataTexture | null = null;

/** The flipbook as a texture: heat in red, coverage in green, hard edged (the smoke puffs in particles.ts use its second row). */
export function flameAtlasTexture(): THREE.DataTexture {
  if (atlas) return atlas;
  const raw = atob(FLAME_ATLAS.data);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const tex = new THREE.DataTexture(bytes, FLAME_ATLAS.width, FLAME_ATLAS.height, THREE.RGFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  atlas = tex;
  return tex;
}

/** The fires' numbers as the shader reads them. */
const FIRES = FORM_ORDER.map((form) => {
  const of = PAGES_OF[form];
  const f = of && FIRE_BOOK.fires[of];
  return { fire: f ? new THREE.Vector4(f.from, f.frames, f.aspect, f.w / PAGE.w) : new THREE.Vector4(0, 0, WICK.aspect, 1), pace: new THREE.Vector3(f?.reach[0] ?? 0, f?.reach[1] ?? 0, !f || f.loops ? 1 : 0) };
});

const UP = [0, 1, 0] as const;

export function createFlames(capacity: number): Flames {
  const geo = new THREE.InstancedBufferGeometry();
  geo.copy(new THREE.PlaneGeometry(1, 1, 1, 6) as unknown as THREE.InstancedBufferGeometry); // (six steps up, for the wind to bend)
  const attribute = (name: string, size: number): THREE.InstancedBufferAttribute => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute(name, a);
    return a;
  };
  const [flame, beat, forms, axes] = [attribute('aFlame', 4), attribute('aBeat', 4), attribute('aForm', 4), attribute('aAxis', 4)];
  // Laid as they come, then written in the order they are drawn in.
  const LAID = 16; // numbers a flame: its foot and height, its beat, its form, age, width and bend, its axis and its pace
  const laid = new Float32Array(capacity * LAID);
  const away = new Float32Array(capacity);
  const order = new Uint16Array(capacity);
  const from = new THREE.Vector3();
  let sorted = false;
  geo.instanceCount = 0;
  const w = worldUniforms;
  const uniforms = {
    uFogNear: w.uFogNear, uFogFar: w.uFogFar, uTime: w.uTime, uWind: w.uWind, uWindDir: w.uWindDir,
    uPages: FIRE_PAGES_UNIFORM, uFlameRamp: { value: flameRampValues() }, uFires: { value: FIRES.map((f) => f.fire) }, uPaces: { value: FIRES.map((f) => f.pace) },
  };
  const shared = { uniforms, vertexShader: VERT, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, forceSinglePass: true, transparent: true, side: THREE.DoubleSide } as const;
  // The light: what is hot stands before what is behind it, what is thin is added to it. The surface tag beneath is left for the second pass to lay.
  const light = new THREE.ShaderMaterial({ ...shared, fragmentShader: LIGHT_FRAG, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false });
  // The body: its depth, for the fog and the bloom, and its own tag, or the post pass would mirror wet ground or grade a person into the flame.
  const body = new THREE.ShaderMaterial({ ...shared, fragmentShader: BODY_FRAG, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor, depthWrite: true });
  // What they hide of the world, all of them before any is drawn: done with the light, a thin tongue would stand dark against the fire behind it.
  const shade = new THREE.ShaderMaterial({ ...shared, fragmentShader: SHADE_FRAG, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, depthWrite: false });
  const mesh = new THREE.Mesh(geo, light);
  const before = new THREE.Mesh(geo, shade);
  const stamp = new THREE.Mesh(geo, body);
  mesh.frustumCulled = before.frustumCulled = stamp.frustumCulled = false;
  before.renderOrder = 1.9;
  mesh.renderOrder = 2;
  stamp.renderOrder = 3; // (after every flame's light)
  mesh.add(stamp, before);
  let count = 0;
  return {
    mesh,
    begin(eye) {
      count = 0;
      sorted = !!eye;
      if (eye) from.set(eye.x, eye.y, eye.z);
    },
    put(x, y, z, height, phase, mirror, hue, gain, form = 'torch', age = -1, axis = UP, wide = 1, bend = BEND, full) {
      if (count >= capacity) return false;
      const k = count * LAID;
      laid[k] = x, laid[k + 1] = y, laid[k + 2] = z, laid[k + 3] = height;
      laid[k + 4] = phase, laid[k + 5] = mirror, laid[k + 6] = HUE_ORDER.indexOf(hue), laid[k + 7] = gain;
      laid[k + 8] = FORM_ORDER.indexOf(form), laid[k + 9] = age, laid[k + 10] = wide, laid[k + 11] = bend;
      laid[k + 12] = axis[0], laid[k + 13] = axis[1], laid[k + 14] = axis[2], laid[k + 15] = paceOf(form, full);
      away[count] = (x - from.x) ** 2 + (z - from.z) ** 2;
      order[count] = count;
      count++;
      return true;
    },
    end() {
      if (sorted) order.subarray(0, count).sort((a, b) => away[b] - away[a]);
      for (let i = 0; i < count; i++) {
        const k = order[i] * LAID;
        flame.setXYZW(i, laid[k], laid[k + 1], laid[k + 2], laid[k + 3]);
        beat.setXYZW(i, laid[k + 4], laid[k + 5], laid[k + 6], laid[k + 7]);
        forms.setXYZW(i, laid[k + 8], laid[k + 9], laid[k + 10], laid[k + 11]);
        axes.setXYZW(i, laid[k + 12], laid[k + 13], laid[k + 14], laid[k + 15]);
      }
      geo.instanceCount = count;
      stamp.visible = count > 0;
      flame.needsUpdate = beat.needsUpdate = forms.needsUpdate = axes.needsUpdate = true;
    },
  };
}
