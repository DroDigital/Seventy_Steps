/**
 * The menus' showcase (2026-12-23, asked for: every menu made to look better): a thing of the game, a weapon, a relic, the investigator
 * himself, stood before a dark ground in a light of its own (a warm key from the upper left, a cool sky, a violet edge from behind) and
 * turned slowly, for the pictures beside the Elder Sign's, the merchants' and the journal's lists (ui/leafArt.ts). It is drawn by the
 * menus' own small renderer (render/showRenderer.ts), so nothing of the game's pipeline, its grade, its night or its fog is in it, and drawn
 * finer than it is shown, so its edges are smooth. Where there is no second WebGL context to be had it says so (`paint` is false) and the menus draw the
 * thing's sign instead. Render only.
 */

import * as THREE from 'three';
import { FIGURE_TINT_GLSL, PLAYER_EYES_FRAG } from './shaders/figureSkin';
import { HOLLOW_PLACE, LOOSE_COAT_PLACE, LOOSE_COAT_VERT } from './shaders/looseCoat';
import { SKIN_BLEND } from './shaders/skin';
import { sheetsOf } from './models/modelSheet';
import { showRenderer } from './showRenderer';
import { UV_PER_TEXTURE } from './textures';

/** How a thing is shown: `lie` for what is long (its -y is laid up to the right), `stand` for what stands on its foot; turned right round, or swayed about the side it is best seen from. */
export interface Pose {
  way: 'lie' | 'stand';
  spin: 'round' | 'sway';
  from?: number; // radians: the side it is first seen from
  pitch?: number; // radians: how far the eye looks down on it
  fill?: number; // the share of the picture it takes, 0.86 by default
  roll?: number; // a lying thing's slope
}

export interface Exhibit {
  scene: THREE.Scene;
  holder: THREE.Group; // turned by `paint`
  camera: THREE.PerspectiveCamera;
  pose: Pose;
  half: THREE.Vector3; // half its bounds as it is shown, for the fit
  lit?: THREE.Vector4; // the lantern that burns in it, where one does: where, and how strongly
  hue?: THREE.Vector3; // and of what colour that is (lamp oil's, where it is not said)
  tick?: (time: number) => void;
  /** Called once it is posed, turned and stood where it is drawn: for what hangs on it and is solved in the world. */
  hang?: (time: number) => void;
}

const VERT = /* glsl */ `
uniform vec2 uUvScale;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
varying vec3 vTint;
#ifdef FIGURE_EYES
varying vec3 vBind;
#endif
#ifdef FIGURE_SKIN
uniform highp sampler2D uBones;
uniform vec4 uJoint[64]; // (the creatures' blend, which a figure's skin shares, may name it for what is cut away: a figure has none)
attribute vec4 aSkinIndex;
attribute vec4 aSkinWeight;
${SKIN_BLEND}
${LOOSE_COAT_VERT}
#endif
#ifdef FIGURE_FORM // a body with a page of its forms: the bind's own axes, as its bones have them here (skinnedTurn: shaders/skin.ts)
varying vec3 vFormX;
varying vec3 vFormY;
#endif
#ifdef FIGURE_LIT
attribute float aSplat; // how glossy a face of what he carries is
varying float vGloss;
#endif
#ifdef FORM_APART
attribute vec2 aFormUv; // where that page has a point, if its colours lie elsewhere (shaders/playerShade.ts)
varying vec2 vFormUv;
#endif
#ifdef UNDER_COAT
attribute float aUnder; // what his coat lies over
#endif
void main() {
  vec3 at = position, n = normal;
#ifdef FIGURE_EYES
  vBind = position;
#endif
#ifdef FIGURE_SKIN
  ${LOOSE_COAT_PLACE}
  skinBlend(loose, normal + cross(looseLeans, normal), 0, aSkinIndex, aSkinWeight, 1.0, at, n);
  ${HOLLOW_PLACE('at')}
#endif
  vec4 wp = modelMatrix * vec4(at, 1.0);
  vP = wp.xyz;
  vN = normalize(mat3(modelMatrix) * n);
  vTint = color;
  vUv = uv * uUvScale;
  vec4 vp = viewMatrix * wp;
  gl_Position = projectionMatrix * vp;
#ifdef FIGURE_FORM
  vFormX = mat3(modelMatrix) * skinTurn(skinnedTurn, vec3(1.0, 0.0, 0.0) + cross(looseLeans, vec3(1.0, 0.0, 0.0)));
  vFormY = mat3(modelMatrix) * skinTurn(skinnedTurn, vec3(0.0, 1.0, 0.0) + cross(looseLeans, vec3(0.0, 1.0, 0.0)));
#endif
#ifdef FORM_APART
  vFormUv = aFormUv;
#endif
#ifdef FIGURE_LIT
  vGloss = aSplat;
#endif
#ifdef UNDER_COAT
  vec4 behind = projectionMatrix * vec4(vp.xyz * (1.0 + 0.06 * aUnder / max(length(vp.xyz), 0.2)), 1.0);
  gl_Position.z = behind.z / behind.w * gl_Position.w;
#endif
}`;

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uGlow;
uniform float uOpacity;
uniform float uDim;
uniform float uPaint;
uniform float uRim;
uniform vec3 uGloss;
uniform vec4 uLamp;
uniform vec3 uLampHue;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
varying vec3 vTint;
#ifdef FIGURE_EYES
varying vec3 vBind;
uniform vec4 uEyes;
uniform float uBlink;
#endif
#ifdef PLAYER_EYES
uniform vec2 uGaze;
#endif
#ifdef FIGURE_FORM
varying vec3 vFormX;
varying vec3 vFormY;
uniform sampler2D uForm; // which way a texel looks, its folds and seams with it (rgb), and its gloss (a)
#endif
#ifdef FORM_APART
varying vec2 vFormUv;
#else
#define vFormUv vUv
#endif
#ifdef FIGURE_LIT
varying float vGloss;
#endif
#ifdef FIGURE_TINT
uniform sampler2D uTint; // what each of a body's colours is shown as
#endif
${FIGURE_TINT_GLSL}const vec3 KEY = normalize(vec3(-0.62, 0.78, 0.66));
const vec3 RIM = normalize(vec3(0.7, 0.35, -0.78));
void main() {
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
#ifdef FLIP_SIDED
  n = -n; // (the far wall of a liquid, drawn before its near one: what faces us there is its inside)
#endif
  vec3 v = normalize(cameraPosition - vP);
  vec3 tex = texture2D(uMap, vUv).rgb;
#ifdef FIGURE_TINT
  tex = figureTint(uTint, tex);
#endif
#ifdef PLAYER_EYES
${PLAYER_EYES_FRAG}
#endif
  vec3 gloss = uGloss;
#ifdef FIGURE_FORM
  vec4 form = texture2D(uForm, vFormUv);
  vec3 way = form.xyz * 2.0 - 1.0;
  vec3 fx = normalize(vFormX), fy = normalize(vFormY);
  n = normalize(fx * way.x + fy * way.y + cross(fx, fy) * way.z);
  gloss = vec3(0.7 * form.a * form.a, mix(5.0, 40.0, form.a * form.a), smoothstep(0.6, 0.92, form.a));
#elif defined(FIGURE_LIT)
  tex = mix(tex, vec3(0.5), smoothstep(0.5, 0.62, vGloss)); // (lacquer, horn and metal are plain)
  gloss = vec3(0.8 * vGloss * vGloss, mix(5.0, 40.0, vGloss * vGloss), smoothstep(0.6, 0.92, vGloss));
#endif
  vec3 body = tex * vTint * uPaint;
  float key = max(dot(n, KEY), 0.0);
  float wrap = max((dot(n, KEY) + 0.35) / 1.35, 0.0);
  vec3 light = mix(vec3(0.21, 0.2, 0.27), vec3(0.5, 0.52, 0.66), n.y * 0.5 + 0.5) + vec3(1.62, 1.44, 1.18) * mix(wrap * wrap, key, 0.55);
  vec3 glint = vec3(0.0);
  if (uLamp.w > 0.0) { // the lantern at his belt: its light on what is near it, and in what shines there
    vec3 to = uLamp.xyz - vP;
    float d = length(to);
    to /= max(d, 1e-4);
    vec3 falls = uLampHue * uLamp.w / (1.0 + 11.0 * d * d);
    light += falls * 3.0 * max(dot(n, to) * 0.62 + 0.38, 0.0);
    glint = falls * 2.2 * gloss.x * pow(max(dot(n, normalize(to + v)), 0.0), max(gloss.y * 0.7, 1.0));
  }
  vec3 col = body * light;
  vec3 h = normalize(KEY + v);
  float spec = gloss.x * pow(max(dot(n, h), 0.0), max(gloss.y, 1.0));
  vec3 hr = normalize(RIM + v);
  spec += 0.5 * gloss.x * pow(max(dot(n, hr), 0.0), max(gloss.y * 0.6, 1.0));
  col += (spec + glint) * mix(vec3(1.0, 0.95, 0.86), body * 2.4, gloss.z);
  float edge = uRim * pow(1.0 - max(dot(n, v), 0.0), 2.6) * smoothstep(-0.25, 0.65, dot(n, RIM));
  col += (vec3(0.44, 0.38, 0.7) + body * 0.5) * edge * 0.85;
  col = mix(col, body * (1.15 + 0.55 * max(dot(n, v), 0.0)), uGlow);
  col = min(col, vec3(1.0) - exp(-col * 1.35)); // (bright faces roll off and keep their colour)
#ifdef CLEAR
  float glassEdge = pow(1.0 - max(dot(n, v), 0.0), 1.8);
  float a = clamp(uOpacity * (0.35 + 1.5 * glassEdge) + spec, 0.0, 0.95);
  gl_FragColor = vec4((col + spec) * uDim, a);
#else
  gl_FragColor = vec4(col * uDim, uOpacity);
#endif
}`;

export type Matter = 'metal' | 'wood' | 'stone' | 'cloth' | 'leather' | 'bone' | 'glass' | 'liquid' | 'glow';
const GLOSS: Readonly<Record<Matter, readonly [number, number, number]>> = {
  metal: [0.75, 22, 0.55], wood: [0.1, 12, 0.4], stone: [0.14, 16, 0.3], cloth: [0, 1, 0], leather: [0.22, 14, 0.4], bone: [0.2, 18, 0.2], glass: [0.9, 46, 0], liquid: [0.35, 20, 0.5], glow: [0, 1, 0],
};

const lamp = new THREE.Vector4(0, 0, 0, 0); // the one lantern, where the investigator is shown
const OILS_HUE = [1, 0.58, 0.24] as const; // lamp oil's
const lampHue = new THREE.Vector3(...OILS_HUE);

/** The material of a thing on show: its texture and its vertex colours in the showcase's light. */
export function showMaterial(map: THREE.Texture, matter: Matter, o: { glow?: number; opacity?: number; uv?: number; gloss?: readonly [number, number, number] } = {}): THREE.ShaderMaterial {
  const clear = matter === 'glass';
  const m = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: map },
      uUvScale: { value: new THREE.Vector2(1, 1).multiplyScalar(o.uv ?? 1 / UV_PER_TEXTURE) },
      uGlow: { value: o.glow ?? (matter === 'glow' ? 1 : 0) },
      uOpacity: { value: o.opacity ?? (clear ? 0.34 : matter === 'liquid' ? 0.86 : 1) },
      uDim: { value: 1 },
      uPaint: { value: 1 }, // how much of its own brightness it is shown with
      uRim: { value: 1 }, // and how much of the light from behind that rounds a thing off its page
      uGloss: { value: new THREE.Vector3(...(o.gloss ?? GLOSS[matter])) },
      uLamp: { value: lamp },
      uLampHue: { value: lampHue },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    vertexColors: true,
    side: THREE.DoubleSide,
    defines: clear ? { CLEAR: '' } : {},
  });
  if (clear || matter === 'liquid') Object.assign(m, { transparent: true, depthWrite: matter === 'liquid', side: clear ? THREE.FrontSide : THREE.DoubleSide, forceSinglePass: clear }); // (a liquid's far wall first, then its near one: in one pass half of it showed its back through its front, up to a hard line down its middle)
  return m;
}

/** A figure built for the world (a loot figure, the investigator), its materials exchanged for the showcase's; `paint`: how much of its own brightness it is shown with. */
export function onShow(root: THREE.Object3D, paint = 1): void {
  const made = new Map<THREE.Material, THREE.ShaderMaterial>();
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.lantern) return; // (his lantern is lit for a page as it is built: lanternBody.ts)
    const was = o.material as THREE.ShaderMaterial;
    let m = made.get(was);
    if (!m) {
      const u = was.uniforms;
      const surface = (was.uniforms.uOpacity?.value ?? 1) < 1 ? (was.userData.emissive > 0.3 ? 'liquid' : 'glass') : 'cloth';
      const g = u.uGloss?.value as THREE.Vector3 | undefined;
      m = showMaterial(u.uMap.value as THREE.Texture, surface, { glow: was.userData.emissive as number, gloss: g && surface === 'cloth' ? [Math.min(0.8, g.x), g.y, g.z] : undefined });
      (m.uniforms.uUvScale.value as THREE.Vector2).copy(u.uUvScale.value as THREE.Vector2);
      m.uniforms.uPaint.value = paint;
      for (const name of ['uBones', 'uEyes', 'uBlink', 'uGaze']) if (u[name]) m.uniforms[name] = u[name];
      for (const d of ['FIGURE_SKIN', 'FITTED_FIGURE', 'FIGURE_EYES', 'PLAYER_EYES', 'FIGURE_FORM', 'FORM_APART', 'FIGURE_LIT', 'UNDER_COAT', 'LOOSE_COAT', 'FIGURE_TINT']) if (was.defines?.[d] !== undefined) m.defines[d] = '';
      if (m.defines.FIGURE_FORM !== undefined) m.uniforms.uForm = u.uMap2; // (his page of forms comes where the ground has its road's texture)
      if (m.defines.FIGURE_TINT !== undefined) m.uniforms.uTint = u.uMap3; // (and what his colours become where it has its patches')
      if (m.defines.FITTED_FIGURE !== undefined) m.side = was.side; // (a modelled body's garments have an inside of their own, drawn a little behind their outside: seen from both sides that would cover it)
      made.set(was, m);
    }
    o.material = m;
    o.frustumCulled = false;
  });
}

const LONG = 21; // degrees: the lens

/** Stands a thing in a scene of its own, centred, and says how it fits. */
export function exhibit(root: THREE.Object3D, pose: Pose, bounds?: THREE.Box3): Exhibit {
  root.updateMatrixWorld(true);
  const box = bounds ?? new THREE.Box3().setFromObject(root, true);
  const mid = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const set = new THREE.Group();
  root.position.sub(mid);
  set.add(root);
  const holder = new THREE.Group();
  holder.add(set);
  const scene = new THREE.Scene();
  scene.add(holder);
  const round = Math.hypot(size.x, size.z) / 2;
  const half = pose.way === 'lie' ? new THREE.Vector3(size.y / 2, Math.max(size.x, size.z) / 2, Math.max(size.x, size.z) / 2) : new THREE.Vector3(pose.spin === 'round' ? round : Math.max(size.x, size.z) / 2, size.y / 2, round);
  return { scene, holder, camera: new THREE.PerspectiveCamera(LONG, 1, 0.01, 100), pose, half };
}

const [Y, Z] = [new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)];
const [q0, q1] = [new THREE.Quaternion(), new THREE.Quaternion()];

/** Turns it to `angle` and sets the camera so it fills its share of a picture `w` by `h`. */
function place(x: Exhibit, w: number, h: number, angle: number): void {
  const { pose, half, camera, holder } = x;
  const aspect = w / h;
  if (camera.aspect !== aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  const turn = (pose.from ?? 0) + angle;
  const pitch = pose.pitch ?? (pose.way === 'lie' ? 0 : 0.2);
  let across: number;
  let up: number;
  if (pose.way === 'lie') {
    const roll = pose.roll ?? 0.46;
    holder.quaternion.copy(q0.setFromAxisAngle(Z, Math.PI / 2 + roll)).multiply(q1.setFromAxisAngle(Y, turn)); // its -y up to the right, turned about its own length
    across = Math.cos(roll) * half.x + Math.sin(roll) * half.y;
    up = Math.sin(roll) * half.x + Math.cos(roll) * half.y;
  } else {
    holder.quaternion.setFromAxisAngle(Y, turn);
    across = half.x;
    up = half.y * Math.cos(pitch) + half.z * Math.sin(pitch);
  }
  const tan = Math.tan(THREE.MathUtils.degToRad(LONG) / 2);
  const fill = pose.fill ?? 0.86;
  const dist = Math.max(up, across / aspect) / (tan * fill) + half.z * 0.8;
  camera.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
  camera.lookAt(0, 0, 0);
}

const LOOK_MS = 10; // how often it is asked whether a program is there
const FINE = 2; // it is drawn so many times finer than it is shown...
const LARGE = 1.4e6; // ...but a picture of more pixels than this: a screen it takes that many of has small ones

/** Whether the menus can show things in the round here. */
export const canShow = (): boolean => showRenderer() !== null;

/**
 * Asks for the programs a thing is drawn with, and resolves once they are there, or once the graphics card has let go of this page's menus and there is nothing
 * to wait for. A first drawing that finds them unmade waits for them with the page's own thread, behind everything else the card has been asked for: twenty
 * seconds in one piece where the processor draws (2027-01-02). Every program of every material, a liquid's far wall too, whose own it is: three's `compileAsync`
 * asks only after the last of each.
 */
export async function paintable(x: Exhibit): Promise<void> {
  const r = showRenderer();
  const gl = r?.getContext();
  if (!r || !gl || gl.isContextLost()) return;
  const made = [...r.compile(x.scene, x.camera)].flatMap((m) => [...(r.properties.get(m) as { programs?: Map<string, { isReady(): boolean }> }).programs?.values() ?? []]);
  while (!gl.isContextLost() && !made.every((program) => program.isReady())) await new Promise((done) => setTimeout(done, LOOK_MS));
}

/** Draws a thing into a canvas, `w` by `h` of its pixels; false where it cannot be. */
export function paint(ctx: CanvasRenderingContext2D, x: Exhibit, w: number, h: number, angle: number, time: number, lit?: THREE.Vector4): boolean {
  const r = showRenderer();
  if (!r) return false;
  const fine = w * h > LARGE ? 1 : FINE;
  if (r.domElement.width !== w * fine || r.domElement.height !== h * fine) r.setSize(w * fine, h * fine, false);
  x.tick?.(time);
  place(x, w, h, angle);
  x.scene.updateMatrixWorld(true);
  x.hang?.(time);
  const burns = lit ?? x.lit;
  if (burns) lamp.copy(burns);
  else lamp.w = 0;
  if (x.hue) lampHue.copy(x.hue);
  else lampHue.set(...OILS_HUE);
  sheetsOf(r).reckon();
  r.render(x.scene, x.camera);
  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(r.domElement, 0, 0, w, h);
  return true;
}

/** Whether what was drawn last had to do without its pictures. */
export function undressed(): boolean {
  const r = showRenderer();
  return !!r && sheetsOf(r).bare;
}

/** When what was drawn last can be drawn anew in the whole of its pictures (models/modelSheet.ts); null where it was, or has none to wait for. */
export function dressed(): Promise<void> | null {
  const r = showRenderer();
  return r && sheetsOf(r).anew();
}
