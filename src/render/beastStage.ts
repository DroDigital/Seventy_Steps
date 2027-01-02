/**
 * A creature on the menus' pages as its own model (2026-12-24, asked for: the creatures' 3D models in the journal in place of their drawn
 * frames). It is the body the game draws, drawn by the game's own hand (render/models/modelViews.ts, docs/CREATURE_MODELS.md): that is given a
 * small world of its own to read, with nothing in it but the creature, which stands there as it does where nothing has stirred it: its idle and no
 * more (2026-12-25, asked for: it walked and struck its blows). So what is bodiless, many or never seen whole is on the page as it is in the
 * dream, and a body made anew is new here too. For the length of a picture the world's light is the page's (a clear one with a breath of the
 * moon in it from the upper left, a violet edge from behind: nothing that stains it) and nothing of the night, its fog, its weather, its shadows
 * or its hues is in it. The eye goes slowly round it, held so that all of it is in the picture (render/beastEye.ts).
 *
 * A body is read when it is first to be shown and made ready a little at a time, so no page stands still for it. Where the models are switched
 * off, or one cannot be read, `modelled` says so and the creature's drawn frames are shown instead (ui/beastView.ts). Render only.
 */

import * as THREE from 'three';
import { createEcs, type Entity } from '../core/ecs';
import { createEventBus } from '../core/events';
import { LIGHTING } from '../data/tuning';
import { assetAt } from '../data/modelAssets';
import type { Variant } from '../data/registry';
import type { EntityDef } from '../data/schema';
import { createStores, type Game } from '../systems/components';
import { resolveCreature } from '../systems/creatures';
import { capsuleEnds, eyeAt, FILL, frameOf, outermost, skinNow, skinOf, skinWhere, viewOf, widened, type Frame, type Skin, type View } from './beastEye';
import { anyBy, bodyIn, GAUGE, meanOf, shineOf, sidesOf, thereOf, type Plate } from './beastGauge';
import type { Look } from './creatureLook';
import { createHalos } from './halos';
import { formOf, isForm } from './models/formRibbons';
import { adriftOf } from './models/modelAdrift';
import type { CreatureModel } from './models/modelFormat';
import { loadCreatureModels, loadedModel } from './models/modelLoad';
import { sheetsOf } from './models/modelSheet';
import { MODELS } from './models/modelSwitch';
import { createModelViews, type ModelViews } from './models/modelViews';
import { TONE_GLSL } from './shaders/tone';
import { showRenderer } from './showRenderer';
import { softenVeils, VEIL_THERE } from './softVeils';
import { worldUniforms } from './worldMaterial';

const STAGE = {
  lens: 18, // degrees: a long one, so a head held toward the eye is not drawn out of its size
  face: [1.1, 0.16] as const, // how much more than its head's own parts is in the picture of a face, and by what share of half its height the head stands over the middle
  from: 0.42, // radians: the side it is first seen from, a little to its left
  sway: [0.5, 15] as const, // how far the eye goes round it to either side, and seconds to and fro
  pitch: [0.17, 0.02, 14] as const, // radians the eye looks down on a small body, and on one so many metres tall
  kept: 4, // bodies whose skins stay with the renderer
  light: [0.27, 0.6, 0.55, 2.4] as const, // how bright a body is, by its own picture, that is shown in the page's light as it is, how far another is made up for, and between what shares...
  bright: [0.97, 0.7] as const, // ...and how bright its brightest parts may come of it: all but so much of it is under this (a pale face over a black coat is no more of it than that, and it is what is looked at)
  eyes: [0.03, 0.34] as const, // how wide the glow about its eyes is, as a share of its height, and how bright
  settle: 36, // steps its cloth and its tails hang before it is first seen
  every: 2, // it is looked at each so many steps as it goes once through its idle, for how far out it comes
  share: 6, // ms of a frame that making one ready may take
  lately: 300, // ms: one that has not been asked for since is no longer waited for
  step: 1 / 30, // seconds: the longest its cloth is let go on for at once (over a longer one a tail flies apart)
  longest: 0.12, // seconds: a page that stood still longer goes on from where it was
  fine: [2, 4] as const, // it is drawn so many times finer than it is shown, and one with veils to it finer still: a haze, not a grid of dots...
  dots: 1400, // ...but a picture this many of them high has enough of them
  veiled: 0.85, // the share of a body that is there, under which it is only partly there
  haze: [0.018, 0.09] as const, // how far such a one melts into itself, and how far off its light is still in the air, as shares of the picture's height...
  melts: 0.35, // ...how much of it does...
  sheds: 0.42, // ...how strong that light is...
  solid: 3, // ...how many times over itself it is laid where only its outline is asked for...
  shines: 1.35, // ...and how much brighter one is by the moon than a body of flesh in the page's light
  heart: 0.1, // metres: a light as wide as this is the body's own, not an eye's
  roomy: 1.12, // how much more than itself is in the picture of one, for the light about it
  burns: [0.8, 0.56] as const, // how bright a body is on the whole that is nothing but light, and by how much of it that is shown, or it were one white blot
  behind: [0.1, 0.42] as const, // how strong the light behind a pale body is, and behind a black one, whose outline is all there is to see of it
  water: 0.3, // the share of the picture's height over which what stands in the water is lost in it
  spare: 0.04, // heights of a body left about it
  rim: 0.04, // the share of a picture at its side over which what flies about a body is lost: no more than the body itself leaves free
  flung: 4, // heights of a body over which no body stands
  least: 0.05, // the share of a face's picture there must be something in: less, and the head is behind something of its own
} as const;

/* The page's light, as the eye has it (right, up, toward the eye). */
type Rgb = readonly [number, number, number];
interface PageLight { key: Rgb; sky: Rgb; away: Rgb; edge: Rgb }
const KEY = new THREE.Vector3(-0.62, 0.62, 0.66).normalize(); // toward the light
const EDGE = new THREE.Vector3(0.72, 0.42, -0.66).normalize(); // toward the one behind
const PAGE: PageLight = {
  key: [1.24, 1.3, 1.38],
  sky: [0.1, 0.11, 0.16],
  away: [-0.35, -0.35, -0.34], // (a light taken away: the side turned from the key is let go into the dark, which a moon's light alone never lets it)
  edge: [0.86, 0.74, 1.5], // from behind
};
/* What is only partly there lets the light through, so no side of it is dark: and white veils with no light and no colour of their own are the moon's, as they are met. */
const SEEN_THROUGH: PageLight = { ...PAGE, sky: [0.14, 0.14, 0.18], away: [0, 0, 0] };
const MOONLIT: PageLight = { key: [0.9, 1.16, 1.46], sky: [0.1, 0.15, 0.24], away: [0, 0, 0], edge: [0.7, 0.9, 1.5] };

/** A body as the models' drawing knows it: its number there, and its own seconds. */
interface Figure { readonly id: Entity; clock: number }

interface Body {
  readonly key: string;
  readonly def: EntityDef;
  readonly variant: Variant | undefined;
  readonly asset: string;
  readonly held: Figure; // itself at the first moment of its idle, for a list and for one who has asked for no motion...
  readonly live: Figure; // ...and idling, on its page
  state: 'known' | 'making' | 'ready' | 'none';
  asked: number; // when it was last wanted while it could not be shown yet, ms
  leaf: boolean; // ...and whether as the picture of a page ever, not only as a face in a list
  time: number; // the page's own seconds as it was last drawn
  seen: number; // seconds it has been shown
  light: number; // how much of the page's light it is shown in...
  black: number; // ...and how much it would be given for its darkness alone, by which there is a light behind it
  veiled: PageLight | null; // the light it is shown in where it is only partly there: veils, a vapour, a jelly
  fine: boolean; // it has veils to it: it is drawn finer than the rest
  shown: number; // the share of its own light it is shown by
  astray: ReadonlySet<number>; // those of its volumes that fly about it (a sheet of music in the wind) or are not shown: not of its picture...
  flown: boolean; // ...and whether anything does fly about it, and goes out of its picture
  skin: Skin | null; // the points the eye is held by; a swarm has none, and goes by its volumes
  beyond: Frame[]; // how far past those it is seen, by the quarter it is seen from
  round: Float32Array | null; // the outermost of it in all of its idle (x, y, z and a radius each), once it has gone through that
  shape: boolean; // it has been wanted for its outline alone, in which nothing of a picture is seen
  undressed: boolean; // a still of it waits for the pictures it wears (models/modelSheet.ts)
}

/* The small world the models' drawing reads. */
const ID = 900_000_000; // (no creature of the game has such a number: what is told by it is told apart)
const world = { ecs: createEcs(createStores()), events: createEventBus(), world: { ground: () => 0 }, player: { id: ID - 1 }, frame: 0 } as unknown as Game;
const LOOK: Look = { state: 'idle', frame: 0, opacity: 1, sink: 0, lash: 0 };
const PLAIN = [1, 1, 1] as const;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(STAGE.lens, 1, 0.05, 2000);
const halos = createHalos(64, 0);
scene.add(halos.mesh);
const bodies = new Map<string, Body>();
const recent: Body[] = []; // drawn of late, the last first
let views: ModelViews | null = null;
let clock = 1; // the seconds of the body on the stage: each has its own (by another's, the tail of one that is being made ready flies apart)
let tall = 1; // the height of the body that is being drawn, metres

/* The world's light and weather for the length of a picture. */
const slots = (worldUniforms.uLamps.value as THREE.Vector4[]).length;
const lamps = Array.from({ length: slots }, () => new THREE.Vector4());
const lampColours = Array.from({ length: slots }, () => new THREE.Vector3());
const NONE = new THREE.Vector4();
const NONES = Array.from({ length: slots }, () => NONE);
const LIGHT = {
  uTime: 0, uRes: new THREE.Vector2(1, 1), uSnap: 0, uAffine: 0, uDisplace: 0, uMind: 0, uMarkCharacters: 0, uClipY: -1e9, uCamPos: camera.position,
  uLightDir: new THREE.Vector3(), uMoonRound: 1, uSheen: new THREE.Vector3(LIGHTING.sheen.stone, LIGHTING.sheen.power, 1), uLightColor: new THREE.Vector3(), uAmbient: new THREE.Vector3(), uGlowColor: new THREE.Vector3(), uFill: new THREE.Vector3(),
  uLanternPos: new THREE.Vector3(), uLanternColor: new THREE.Vector3(), uLanternRange: 1, uLanternDecay: 0, uCharacterLight: 1, uEyeRange: new THREE.Vector2(1e5, 2e5),
  uLamps: lamps, uLampColors: lampColours, uLampWindows: NONES, uLampPlane: NONES, uLampSlot: Array.from({ length: slots }, () => -1), uLSAtlas: null,
  uSpriteWarm: 1, uFogNear: 1e5, uFogFar: 2e5, uFogAmount: 0, uFogColor: new THREE.Vector3(0.3, 0.22, 0.62), // (the fog's colour is what its edges take of the sky)
  uWet: 0, uRain: 0, uShelter: NONE, uDamp: 0, uSoak: 0, uCoatA: NONE, uEmber: new THREE.Vector3(), uTwitch: NONE, uGradeShare: 0,
  uShadow: NONE, uShadowMap: null, uShadowFar: NONE, uShadowFarMap: null, uLShadow: NONE, uLShadowMap: null, uLSlab: NONE, uCage: NONE, uReflect: null, uReflectOn: 0, uMirrorMap: null, uMirrorOn: 0,
};

/** Draws with the page's light over the world's uniforms, and gives the world its own back. */
function underPageLight(draw: () => void): void {
  const kept: [THREE.IUniform, unknown][] = [];
  const all = worldUniforms as unknown as Record<string, THREE.IUniform | undefined>;
  for (const [name, value] of Object.entries(LIGHT)) {
    const u = all[name];
    if (!u) continue;
    kept.push([u, u.value]);
    u.value = value;
  }
  try {
    draw();
  } finally {
    for (const [u, was] of kept) u.value = was;
  }
}

/* The eye. */
const [right, up, toward, focus, way] = Array.from({ length: 5 }, () => new THREE.Vector3());
const basis = new THREE.Matrix4();
const tan = Math.tan(THREE.MathUtils.degToRad(STAGE.lens) / 2);
let eye = eyeAt(0, 0, tan, 1);

/** Turns the eye to `turn` about the body and `pitch` down on it, for a picture `aspect` times as wide as it is high. */
function look(turn: number, pitch: number, aspect: number): void {
  eye = eyeAt(turn, pitch, tan, aspect);
  right.set(...eye.right);
  up.set(...eye.up);
  toward.set(...eye.toward);
}

const pitchOf = (height: number): number => STAGE.pitch[0] + (STAGE.pitch[1] - STAGE.pitch[0]) * Math.min(1, height / STAGE.pitch[2]);

/** Where the outermost of a body is, as this figure of it was laid last. */
function endsOf(b: Body, { id }: Figure): Float32Array {
  const bones = b.skin && views!.bones(id);
  const ends = bones ? skinNow(b.skin!, bones) : capsuleEnds(views!.capsules(id)!, (i) => !b.astray.has(i));
  if (IN_WATER.has(b.def.id)) for (let i = 1; i < ends.length; i += 4) ends[i] = Math.max(0, ends[i]!); // (the rest of it is under the water)
  return ends;
}

/** The room about a body that is seen from `turn`: for what of it is seen past its skin (its veils, the light it sheds), and a little more. */
function roomAbout(b: Body, turn: number): Frame {
  const q = ((((turn - STAGE.from) / (Math.PI / 2)) % 4) + 4) % 4;
  const [a, c] = [b.beyond[Math.floor(q) % 4]!, b.beyond[Math.ceil(q) % 4]!];
  const more = (i: number): number => a[i]! + (c[i]! - a[i]!) * (q % 1) + STAGE.spare * tall;
  return [more(0), more(1), more(2), more(3)];
}

/** The view of all of a body that has these ends, for the eye `turn` about it. */
function whole(b: Body, ends: Float32Array, turn: number, from = eye): View {
  const view = viewOf(widened(frameOf(ends, from, FILL), roomAbout(b, turn)), from, FILL);
  return b.veiled ? { ...view, far: view.far * STAGE.roomy } : view;
}

/** The same for an eye that goes to and fro past `middle`: as far off all the while as it has to be at the most, so the body keeps its size (one with a long tail was half as large from its side as from before it). */
function goingRound(b: Body, ends: Float32Array, turn: number, middle: number): View {
  const view = whole(b, ends, turn);
  const far = [-1, -0.5, 0, 0.5, 1].map((share) => {
    const at = middle + share * STAGE.sway[0];
    return whole(b, ends, at, eyeAt(at, pitchOf(tall), tan, eye.across / eye.upward)).far;
  });
  return { ...view, far: Math.max(view.far, ...far) };
}

/** Stands the eye, and the page's lights with it, for this view of a body. */
function standBefore({ x, y, far }: View, light: number, page = PAGE): void {
  focus.set(0, 0, 0).addScaledVector(right, x).addScaledVector(up, y);
  camera.position.copy(focus).addScaledVector(toward, far);
  camera.quaternion.setFromRotationMatrix(basis.makeBasis(right, up, toward));
  camera.aspect = eye.across / eye.upward;
  camera.near = far * 0.02;
  camera.far = far * 6;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  const from = (dir: THREE.Vector3): THREE.Vector3 => way.set(0, 0, 0).addScaledVector(right, dir.x).addScaledVector(up, dir.y).addScaledVector(toward, dir.z);
  LIGHT.uLightDir.copy(from(KEY));
  LIGHT.uLightColor.set(...page.key).multiplyScalar(light);
  LIGHT.uAmbient.set(...page.sky).multiplyScalar(light);
  ([[KEY, -3, page.away], [EDGE, 3, page.edge]] as const).forEach(([dir, off, rgb], i) => {
    from(dir).multiplyScalar(far * off).add(focus);
    lamps[i]!.set(way.x, way.y, way.z, far * 400);
    lampColours[i]!.set(...rgb).multiplyScalar(light);
  });
}

/* The picture: drawn finer than it is shown into a target that holds more than white, and brought from there to the page. */
const picture = new THREE.WebGLRenderTarget(1, 1, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
const haze = new THREE.WebGLRenderTarget(1, 1, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); // ...and of what is only partly there: with its coarser levels, for the light it sheds
const print = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms: { tPicture: { value: picture.texture }, uFine: { value: 1 }, uOver: { value: 1 }, uHaze: { value: new THREE.Vector4() }, uShown: { value: 1 } },
  vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: /* glsl */ `
uniform sampler2D tPicture;
uniform int uFine; // so many of its samples across make a pixel of the page...
uniform int uOver; // ...which is the mean of so many: what is only partly there is laid by a pattern of four, and there is none in the mean of four
uniform vec4 uHaze; // of what is only partly there: which of the picture's coarser levels it melts into, and how much of it does; which its light is in the air at, and how strong
uniform float uShown; // the share of its own light a body of nothing but light is shown by
${TONE_GLSL}
vec4 dimly(float level) { // the picture as a coarser level has it, with no edge between one texel and the next
  vec2 size = vec2(textureSize(tPicture, 0)), at = gl_FragCoord.xy * float(uFine) / size, by = 0.5 * exp2(level) / size;
  vec4 c = 0.25 * (textureLod(tPicture, at + by, level) + textureLod(tPicture, at - by, level) + textureLod(tPicture, at + vec2(by.x, -by.y), level) + textureLod(tPicture, at + vec2(-by.x, by.y), level));
  return vec4(toneMap(max(c.rgb, vec3(0.0))), min(c.a, 1.0));
}
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy) * uFine - (uOver - uFine) / 2, last = textureSize(tPicture, 0) - 1;
  vec4 sum = vec4(0.0);
  for (int y = 0; y < uOver; y++) for (int x = 0; x < uOver; x++) {
    vec4 c = texelFetch(tPicture, clamp(at + ivec2(x, y), ivec2(0), last), 0);
    sum += vec4(toneMap(max(c.rgb, vec3(0.0))), min(c.a, 1.0));
  }
  sum /= float(uOver * uOver);
  if (uHaze.w > 0.0) {
    vec4 air = dimly(uHaze.z);
    sum = mix(sum, dimly(uHaze.x), uHaze.y);
    sum.rgb = sum.rgb * uShown + air.rgb * uHaze.w;
    if (uShown < 1.0) sum.rgb *= mix(vec3(0.4, 0.62, 1.0), vec3(1.0), smoothstep(0.15, 0.85, max(sum.r, max(sum.g, sum.b)))); // (cold where it is faint)
    sum.a = max(sum.a, 0.7 * max(sum.r, max(sum.g, sum.b)));
  }
  gl_FragColor = sum;
}
`,
  blending: THREE.NoBlending,
  depthTest: false,
  depthWrite: false,
}));
print.frustumCulled = false;

/** Draws the stage, on which `b` stands, into the renderer's own canvas, `w` by `h`. */
function develop(r: THREE.WebGLRenderer, b: Body, w: number, h: number): void {
  if (r.domElement.width !== w || r.domElement.height !== h) r.setSize(w, h, false);
  const [least, most] = STAGE.fine;
  const thin = b.fine || b.veiled !== null;
  const [target, fine] = [b.veiled ? haze : picture, thin ? THREE.MathUtils.clamp(Math.round(STAGE.dots / h), least, most) : least];
  if (target.width !== w * fine || target.height !== h * fine) {
    target.texture.type = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    target.setSize(w * fine, h * fine);
  }
  LIGHT.uTime = clock;
  r.setRenderTarget(target);
  underPageLight(() => r.render(scene, camera));
  r.setRenderTarget(null);
  const { tPicture, uFine, uOver, uHaze, uShown } = print.material.uniforms;
  uShown!.value = b.shown;
  [tPicture!.value, uFine!.value, uOver!.value] = [target.texture, fine, thin ? Math.max(4, fine) : fine];
  const level = (share: number): number => Math.max(0, Math.log2(h * fine * share));
  uHaze!.value.set(level(STAGE.haze[0]), STAGE.melts, level(STAGE.haze[1]), b.veiled ? STAGE.sheds : 0);
  r.render(print, camera);
}

/** The body by this key, or null where there is no model of it, or nothing here to draw one with. */
function bodyOf(key: string): Body | null {
  if (!MODELS.on) return null;
  const known = bodies.get(key);
  if (known) return known;
  const [id, variant] = key.split('#') as [string, Variant | undefined];
  const def = resolveCreature(id, variant);
  const asset = def && assetAt(def);
  if (!def || !asset || !showRenderer()) return null;
  const first = ID + bodies.size * 2;
  const b: Body = {
    key, def, variant, asset, held: { id: first, clock: 0 }, live: { id: first + 1, clock: 0 }, state: 'known', asked: 0, leaf: false, time: 0, seen: 0,
    light: 1, black: 1, veiled: null, fine: false, shown: 1, astray: new Set(), flown: false, skin: null, beyond: [], round: null, shape: true, undressed: false,
  };
  bodies.set(key, b);
  return b;
}

/* Bodies are made ready one at a time, a little to a frame: of those that are wanted now, a page's own picture first, then the faces of a list from its top. */
let busy = false;
let begun = 0; // when this frame's share of it began

function ask(b: Body, leaf: boolean, shape: boolean): void {
  [b.asked, b.leaf, b.shape] = [performance.now(), b.leaf || leaf, b.shape && shape];
  if (!busy) void makeAll();
}

/** Does something with the body on the stage, for its `shape` alone or not: then no picture that it wears is sent for (2026-12-28: a horror not yet met is measured, and seen, as an outline). */
function seenAs<T>(shape: boolean, does: () => T): T {
  const sheets = sheetsOf(showRenderer()!);
  sheets.outline = shape;
  try {
    return does();
  } finally {
    sheets.outline = false;
  }
}

/** Whether there is something of a body still to be made ready: for its page it goes once through its idle as well. */
const wants = (b: Body): boolean => b.state === 'known' || (b.state === 'ready' && b.leaf && !b.round);

async function makeAll(): Promise<void> {
  busy = true;
  for (;;) {
    const wanted = [...bodies.values()].filter((b) => wants(b) && performance.now() - b.asked < STAGE.lately);
    const b = wanted.filter((w) => w.leaf).sort((x, y) => y.asked - x.asked)[0] ?? wanted[0];
    if (!b) break;
    try {
      if (b.state === 'known') {
        b.state = 'making';
        b.state = (await make(b)) ? 'ready' : 'none';
      }
      if (b.state === 'ready' && b.leaf) await goRound(b);
    } catch (error) {
      b.state = 'none';
      console.warn(`${b.key} could not be shown as its model`, error);
    }
  }
  busy = false;
}

/** Waits for the next frame where this one has given its share. */
async function rest(): Promise<void> {
  if (performance.now() - begun < STAGE.share) return;
  if (views) clear();
  await new Promise<void>((then) => void requestAnimationFrame(() => then()));
  begun = performance.now();
}

/** Reads a body's model and makes it ready to be drawn: its programs, its cloth, its measures. False where it is not to be shown. */
async function make(b: Body): Promise<boolean> {
  await loadCreatureModels([b.asset]);
  const model = loadedModel(b.asset);
  if (!model) return false;
  await rest();
  const before = new Set(scene.children);
  seenAs(b.shape, () => lay(b, b.held, 0));
  const made = scene.children.filter((o) => !before.has(o)) as THREE.Mesh[];
  for (const o of made) {
    plainly(o.material as THREE.ShaderMaterial);
    b.fine = softenVeils(o.geometry) || b.fine;
  }
  const r = showRenderer()!;
  const programs = made.map((o) => r.compileAsync(o, camera, scene));
  clear();
  await Promise.all(programs);
  for (let i = 0; i < STAGE.settle; i++) {
    await rest();
    seenAs(b.shape, () => lay(b, b.held, STAGE.step));
  }
  return measure(b, r, model);
}

/** Lets a body go once through its idle, unseen, and keeps how far out it comes in it: by that the eye is held before it, so nothing it does there is out of the picture or moves it. */
async function goRound(b: Body): Promise<void> {
  const steps = Math.ceil(loadedModel(b.asset)!.clips.get('idle')!.frames / 60 / STAGE.step);
  let round: Float32Array = new Float32Array();
  for (let i = -STAGE.settle; i < steps; i++) { // (what hangs from it comes to hang first)
    await rest();
    seenAs(b.shape, () => lay(b, b.live, STAGE.step));
    if (i < 0 || i % STAGE.every) continue;
    const ends = endsOf(b, b.live);
    const all = new Float32Array(round.length + ends.length);
    all.set(round);
    all.set(ends, round.length);
    round = outermost(all);
  }
  b.round = round;
}

const STEPS = /(\[(?:int\()?cell\.x\)? \+ (?:int\()?cell\.y\)? \* 4\]) \+ 0\.5\) \/ 16\.0/g; // the sixteen steps by which what is only partly there thins out: near by they show, so each dot takes them a little elsewhere

/** What a body's look owes to the night it is met in and the mind it is met with is not in its portrait: that it still reads from far off, and the hues, the holes and the slips of a great one that will not hold its shape. */
function plainly(material: THREE.ShaderMaterial): void {
  const u = material.uniforms;
  if (u.uFarRead) u.uFarRead.value = new THREE.Vector4(1e5, 2e5, 0, 0);
  if (u.uFarMarks) u.uFarMarks.value = 0;
  if (u.uFarGlow) u.uFarGlow.value = new THREE.Vector3();
  if (u.uEldritch) u.uEldritch.value = 0;
  material.fragmentShader = material.fragmentShader.replace(STEPS, '$1 + hash12(gl_FragCoord.xy)) / 16.0').replace(VEIL_THERE.from, VEIL_THERE.to);
}

/** Has the models' own hand draw a body `dt` seconds on: idling, or held at the first moment of that. */
function lay(b: Body, figure: Figure, dt: number): void {
  for (; dt > STAGE.step * 1.01; dt -= STAGE.step) lay(b, figure, STAGE.step);
  views ??= first();
  tall = loadedModel(b.asset)!.height;
  clock = figure.clock += dt;
  if (figure === b.held) views.pins.set(figure.id, { clip: 'idle', frame: 0 });
  const was = { ...MODELS };
  Object.assign(MODELS, { all: true, detail: 1e4, volumes: true }); // every creature's, at its finest, and where its parts are
  try {
    halos.begin();
    views.begin(clock, camera);
    views.draw({ id: figure.id, cid: b.def.id, variant: b.variant, def: b.def, look: LOOK, x: 0, y: 0, z: 0, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 0, realm: PLAIN, out: 1, wade: 0, voice: 0 });
    views.end();
    halos.end();
  } finally {
    Object.assign(MODELS, was);
  }
  for (const o of scene.children) for (const of of ['uNightSky', 'uNightMoon']) ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms?.[of]?.value.set(0, 0, 0); // (a great one takes more of the night's sky than the rest: there is none here)
}

/** Nothing is drawn: the bodies on the stage are not in the light of the game's own moon and lamps either. */
function clear(): void {
  views!.begin(clock, camera);
  views!.end();
}

/** The models' own drawing over the stage, with no body made that is not asked for. */
function first(): ModelViews {
  const on = MODELS.on;
  MODELS.on = false;
  try {
    return createModelViews(scene, world, (x, y, z, radius, rgb, gain) => void (radius < STAGE.heart ? halos.put(x, y, z, STAGE.eyes[0] * tall + radius, rgb, STAGE.eyes[1] * Math.min(1, gain)) : halos.put(x, y, z, radius, rgb, gain)));
  } finally {
    MODELS.on = on;
  }
}

/** How much of the page's light a body is shown in, by how many texels of its picture are how bright (of 256) and how much of it is `there`: a black one and a thin one are given more, a white one less, so each is seen for what it is and neither is lost on the page nor burnt out, nor a pale face over a black coat; and how much its darkness alone would have it given. */
function lightFor(texels: Uint32Array, there: number): readonly [light: number, black: number] {
  const [[middle, bend, least, most], [share, bright]] = [STAGE.light, STAGE.bright];
  const all = texels.reduce((a, n) => a + n, 0);
  const mean = meanOf(texels) * there;
  let [top, under] = [0, 0];
  while (under < all * share) under += texels[top++]!;
  const black = Math.max(least, Math.min(most, (middle / Math.max(mean, 0.01)) ** bend));
  return [Math.max(least, Math.min(black, bright / (top / 255) / there)), black];
}

/** A small picture and what it is taken on. */
interface Taken extends Plate { readonly target: THREE.WebGLRenderTarget }

function plateOf(within: number): Taken {
  const n = GAUGE.across * within;
  return { within, texels: new Uint8Array(n * n * 4), target: new THREE.WebGLRenderTarget(n, n) };
}

/** Takes a small picture of the body on the stage. */
function take(r: THREE.WebGLRenderer, { target, texels }: Taken, view: View): void {
  standBefore(view, 1);
  r.setRenderTarget(target);
  underPageLight(() => r.render(scene, camera));
  r.readRenderTargetPixels(target, 0, 0, target.width, target.height, texels);
  r.setRenderTarget(null);
}

/** A body's small picture from one side, by which it is measured: how it was seen, the squares there is something of it in, and from where to where those go, metres to the right and up. */
interface Seen { view: View; body: Uint8Array; from: readonly [x: number, y: number]; to: readonly [x: number, y: number] }

/**
 * Measures a body once from its four sides, in a small picture of it from each: which of its skin and its volumes are to be seen (what it only
 * shows in a later act of its fight is not, and what flies about it is not of it), and how far past those it is seen. False where there is
 * nothing of it to be seen, or its parts are flung far about it: such a one is shown as it was drawn.
 */
async function measure(b: Body, r: THREE.WebGLRenderer, model: CreatureModel): Promise<boolean> {
  const { id } = b.held;
  const [fine, coarse] = [plateOf(GAUGE.within), plateOf(1)] as const;
  const skin = views!.bones(id) ? skinOf(isForm(model) ? formOf(model).lod : model.lods[0]!, model.bones.length) : null;
  const seen: Seen[] = [];
  const [gone, astray] = [new Set<number>(), new Set<number>()];
  let volumes: Float32Array = new Float32Array();
  let ends = volumes;
  const from = (side: number): void => look(STAGE.from + (side * Math.PI) / 2, pitchOf(model.height), 1);
  const seeFrom = (side: number): Seen | null => {
    lay(b, b.held, 0);
    from(side);
    volumes = capsuleEnds(views!.capsules(id)!);
    ends = skin ? skinNow(skin, views!.bones(id)!) : volumes;
    const found = seenIn(r, fine, frameOf(volumes, eye, 0), model.height);
    if (found && !side) {
      take(r, coarse, found.view); // (no finer than the eye takes it in: in the other every glint of it counts)
      lightBy(b, coarse);
    }
    clear();
    return found;
  };
  for (let side = 0; side < 4; side++) {
    await rest();
    const found = seenAs(b.shape, () => seeFrom(side));
    if (!found) break;
    seen.push(found);
    for (const i of unseen(volumes, found)) astray.add(i >> 1);
    if (skin) for (const i of unseen(ends, found)) gone.add(i);
  }
  for (const { target } of [fine, coarse]) target.dispose();
  if (seen.length < 4) return false;
  if (astray.size * 8 < volumes.length) b.astray = astray; // (or all of them were)
  const about = new Set(adriftOf(model)?.bones);
  b.flown = about.size > 0;
  if (skin) b.skin = skinWhere(skin, (i) => !gone.has(i) && !about.has(skin.bones[i]!));
  seen.forEach((found, side) => {
    from(side);
    b.beyond.push(pastOf(ends, (i) => (skin ? !gone.has(i) : !b.astray.has(i >> 1)), found));
  });
  return true;
}

/** How far a body is seen past those of its ends that are its `own`, to each side. */
function pastOf(ends: Float32Array, own: (i: number) => boolean, { view, from, to }: Seen): Frame {
  let [left, right, foot, head] = [Infinity, -Infinity, Infinity, -Infinity];
  eachSeen(ends, view, ([x, y], radius, i) => {
    if (own(i)) [left, right, foot, head] = [Math.min(left, x - radius), Math.max(right, x + radius), Math.min(foot, y - radius), Math.max(head, y + radius)];
  });
  const past = (by: number): number => Math.max(0, by - (2 * tan * view.far) / GAUGE.across); // (but for the square it is measured by)
  return [past(left - from[0]), past(to[0] - right), past(foot - from[1]), past(to[1] - head)];
}

/** Each of these ends as `view` shows it: metres to the right and up in the plane the body stands in, and its radius there. */
function eachSeen(ends: Float32Array, view: View, then: (at: [x: number, y: number], radius: number, i: number) => void): void {
  for (let i = 0; i < ends.length; i += 4) {
    way.set(ends[i]!, ends[i + 1]!, ends[i + 2]!);
    const larger = view.far / (view.far - way.dot(toward));
    then([view.x + (way.dot(right) - view.x) * larger, view.y + (way.dot(up) - view.y) * larger], ends[i + 3]! * larger, i / 4);
  }
}

/** Which of these ends there is nothing to be seen of. */
function unseen(ends: Float32Array, { view, body }: Seen): number[] {
  const square = (2 * tan * view.far) / GAUGE.across;
  const out: number[] = [];
  const [x, y] = [view.x, view.y].map((middle) => (at: number) => Math.floor((at - middle) / square + GAUGE.across / 2)) as [(at: number) => number, (at: number) => number];
  eachSeen(ends, view, (at, radius, i) => {
    if (!anyBy(body, x(at[0]), y(at[1]), radius / square)) out.push(i);
  });
  return out;
}

/** What is seen of a body whose volumes have these sides: looked at from further off until all of it is in the picture. */
function seenIn(r: THREE.WebGLRenderer, plate: Taken, sides: Frame, height: number): Seen | null {
  let found: Seen | null = null;
  if (sides[2] + sides[3] > height * STAGE.flung) return null;
  for (let wide = 0.6; wide < 6; wide *= 2.6) {
    const by = wide * Math.max(sides[0] + sides[1], sides[2] + sides[3], height);
    const view = viewOf(widened(sides, [by, by, by, by]), eye, 1);
    take(r, plate, view);
    const body = bodyIn(plate);
    const its = sidesOf(body);
    if (!its) return found;
    const at = (middle: number, square: number): number => middle + ((square / GAUGE.across) * 2 - 1) * tan * view.far;
    found = { view, body, from: [at(view.x, its[0]), at(view.y, its[1])], to: [at(view.x, its[2] + 1), at(view.y, its[3] + 1)] };
    if (Math.min(its[0], its[1]) > 0 && Math.max(its[2], its[3]) < GAUGE.across - 1) break;
  }
  return found;
}

/** The light a body is shown in, by a small picture of it. */
function lightBy(b: Body, plate: Plate): void {
  const [shine, there] = [shineOf(plate, bodyIn(plate)), thereOf(plate)];
  [b.light, b.black] = lightFor(shine, there);
  const { plan, meta } = loadedModel(b.asset)!;
  if (there < STAGE.veiled) b.veiled = plan === 'form' && !(meta.form as { light?: readonly unknown[] } | undefined)?.light?.length ? MOONLIT : SEEN_THROUGH;
  if (b.veiled === MOONLIT) [b.light, b.black] = [b.light * STAGE.shines, b.black * STAGE.shines];
  if (b.veiled && meanOf(shine) > STAGE.burns[0]) b.shown = STAGE.burns[1];
}

let soft: HTMLCanvasElement | null = null; // a dark round and a light one, side by side

/** Lays a soft round of `rgb` about (x, y), `wide` and `high` pixels from its middle to its edge. */
function round(ctx: CanvasRenderingContext2D, rgb: string, x: number, y: number, wide: number, high: number, alpha: number): void {
  if (!soft) {
    soft = Object.assign(document.createElement('canvas'), { width: 64, height: 32 });
    const s = soft.getContext('2d')!;
    ['0,0,0', '122,112,176'].forEach((c, i) => {
      const g = s.createRadialGradient(16 + i * 32, 16, 0, 16 + i * 32, 16, 16);
      for (const [at, a] of [[0, 1], [0.2, 0.82], [0.45, 0.42], [0.72, 0.12], [1, 0]] as const) g.addColorStop(at, `rgba(${c},${a})`);
      s.fillStyle = g;
      s.fillRect(i * 32, 0, 32, 32);
    });
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(soft, rgb === 'dark' ? 0 : 32, 0, 32, 32, x - wide, y - high, wide * 2, high * 2);
}

/** What lies about it on the page, behind what is there of it: a breath of light, more behind a black body, and with its volumes given its shadow on the ground, a soft dark under each part of it that is near the ground. */
function about(ctx: CanvasRenderingContext2D, b: Body, w: number, h: number, caps: Float32Array | null): void {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  ctx.imageSmoothingEnabled = true;
  const [[, , least, most], [pale, black]] = [STAGE.light, STAGE.behind];
  round(ctx, 'light', w / 2, h * 0.46, w * 0.5, h * 0.5, pale + (black - pale) * ((b.black - least) / (most - least)) ** 2);
  const reach = tall * 0.3;
  if (caps && !IN_WATER.has(b.def.id)) for (let i = 0; i < caps.length; i += 7) for (const o of b.astray.has(i / 7) ? [] : [i, i + 3]) {
    const r = caps[i + 6]!;
    const over = Math.max(0, caps[o + 1]! - r) / reach;
    if (over >= 1) continue;
    way.set(caps[o]!, 0, caps[o + 2]!).project(camera);
    const wide = ((r * 1.7 + over * reach * 0.6) / (tan * camera.position.distanceTo(focus))) * (h / 2);
    round(ctx, 'dark', ((way.x + 1) / 2) * w, ((1 - way.y) / 2) * h, wide, wide * 0.3, 0.34 * (1 - over) ** 2);
  }
  ctx.restore();
}

/** Loses the foot of a body in the water it stands in: its model ends there. */
function drown(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  way.set(0, 0, 0).project(camera);
  const [from, to] = [((1 - way.y) / 2 - STAGE.water) * h, ((1 - way.y) / 2) * h];
  const deep = ctx.createLinearGradient(0, from, 0, to);
  for (const [at, a] of [[0, 0], [0.5, 0.45], [0.85, 0.94], [1, 1]] as const) deep.addColorStop(at, `rgba(0,0,0,${a})`);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = deep;
  ctx.fillRect(0, from, w, h - from);
  ctx.globalCompositeOperation = 'source-over';
}

/** Lets what flies about a body go softly out of its picture, and not over an edge. */
function letGo(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const [x, y] = [w * STAGE.rim, h * STAGE.rim];
  ctx.globalCompositeOperation = 'destination-out';
  for (const [x0, y0, x1, y1] of [[0, 0, x, 0], [w, 0, w - x, 0], [0, 0, 0, y], [0, h, 0, h - y]] as const) {
    const gone = ctx.createLinearGradient(x0, y0, x1, y1);
    for (const [at, a] of [[0, 1], [0.5, 0.5], [1, 0]] as const) gone.addColorStop(at, `rgba(0,0,0,${a})`);
    ctx.fillStyle = gone;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.globalCompositeOperation = 'source-over';
}

/** Keeps the skins of the few bodies drawn last with the renderer, and lets the others' go. */
function keep(b: Body): void {
  const i = recent.indexOf(b);
  if (i === 0) return;
  if (i > 0) recent.splice(i, 1);
  recent.unshift(b);
  for (const gone of recent.splice(STAGE.kept)) {
    for (const o of scene.children as THREE.Mesh[]) {
      if (!o.name.startsWith(`creature:${gone.asset}:`)) continue;
      o.geometry.dispose();
      for (const u of Object.values((o.material as THREE.ShaderMaterial).uniforms)) if (u.value instanceof THREE.DataTexture && u.value.name.startsWith('creature:')) u.value.dispose();
      for (const page of (o.userData.pages ?? []) as THREE.Texture[]) page.dispose(); // (the small ones it wore till its sheet was whole)
    }
  }
}

const IN_WATER: ReadonlySet<string> = new Set(['martins_beach_horror']); // met in the sea, out of which it rears
const HEAD = /^(head|face|crown|jaws?|hood|snout|muzzle|beak|eyes|brow|skull|mask|horn)/;

/** Which of a body's capsules are its head, or nothing where it has none to speak of. */
function headOf(b: Body, caps: Float32Array): ((i: number) => boolean) | undefined {
  const names = loadedModel(b.asset)!.parts.flatMap((p) => p.capsules.map(() => p.name));
  if (names.length * 7 !== caps.length || !names.some((n) => HEAD.test(n))) return undefined; // (a swarm's are its members')
  return (i) => HEAD.test(names[i]!);
}

/** The ends of a body's `head`, and one more over it, as high as its skin goes there: what can be struck may end under its brow, its horns and its crown. */
function crowned(b: Body, caps: Float32Array, head: (i: number) => boolean): Float32Array {
  const ends = capsuleEnds(caps, head);
  const n = ends.length / 4;
  const middle = (k: number): number => ends.reduce((sum, v, i) => (i % 4 === k ? sum + v : sum), 0) / n;
  let top = views!.head(b.held.id)?.y ?? -Infinity;
  if (b.skin) {
    const bones = new Set(loadedModel(b.asset)!.parts.flatMap((p) => p.capsules).filter((_, i) => head(i)).map(([bone]) => bone));
    const skin = skinNow(b.skin, views!.bones(b.held.id)!);
    for (let i = 0; i < b.skin.bones.length; i++) if (bones.has(b.skin.bones[i]!)) top = Math.max(top, skin[i * 4 + 1]!);
  }
  return top > -Infinity ? Float32Array.from([...ends, middle(0), top, middle(2), 0]) : ends;
}

/** Whether this creature is shown as its model here (until its model is found not to be there, or not to be fit to be seen). */
export const modelled = (key: string): boolean => {
  const b = bodyOf(key);
  return b !== null && b.state !== 'none';
};

export interface Shot {
  readonly time?: number; // the page's own seconds: it goes on by as much as has gone by since it was last drawn
  readonly turned?: number; // radians it has been turned by hand
  readonly still?: boolean; // one moment of it, held
  readonly shape?: boolean; // for its outline alone: nothing about it, and what is only partly there (a vapour, a light) is there for it
  readonly small?: 'face' | 'whole'; // a still for a list, of which its page knows nothing: its head and shoulders, or all of it
  readonly meanwhile?: () => void; // told where a still is drawn that has to be drawn again: it is there, in the small picture that stands in for its own
}

/** Draws a creature as its model, idling, into a canvas `w` by `h` of its pixels. False while it is being made ready, or where it has none (`modelled` says). */
export function paintModel(ctx: CanvasRenderingContext2D, key: string, w: number, h: number, shot: Shot = {}): boolean {
  const b = bodyOf(key);
  if (!b || b.state === 'none') return false;
  const figure = shot.still || shot.small ? b.held : b.live;
  if (b.state !== 'ready' || (figure === b.live && !b.round)) return ask(b, !shot.small, !!shot.shape), false;
  if (shot.small && b.undressed) return false; // (a list's still alone waits: the page of the same body goes on)
  const sheets = sheetsOf(showRenderer()!);
  sheets.reckon();
  sheets.first = !shot.small; // (whom the page is about, before the faces of its list)
  try {
    seenAs(!!shot.shape, () => show(ctx, b, figure, w, h, shot));
  } finally {
    sheets.first = false;
  }
  keep(b);
  if (!shot.small || !sheets.lacking) { // (a page shows the small picture meanwhile: one that is held still there is drawn till it wears its pictures, also where one could not be read just now)
    if (!shot.still || !sheets.bare) return true;
    shot.meanwhile?.();
    return false;
  }
  ctx.clearRect(0, 0, w, h);
  b.undressed = true; // (a still is drawn once: not in the small picture that stands in for its own)
  void sheets.next().then(() => (b.undressed = false)); // (not when all of them are made: in a long list the next is begun before the last is whole)
  return false;
}

/** When a still that was drawn last can be drawn anew in the whole of its pictures, one of which could not be read just now (models/modelSheet.ts); null where it was, or has none to wait for. */
export const paintAnew = (): Promise<void> | null => sheetsOf(showRenderer()!).anew();

/** Draws a body that is ready, `figure` of it, into the page's canvas. */
function show(ctx: CanvasRenderingContext2D, b: Body, figure: Figure, w: number, h: number, shot: Shot): void {
  const middle = STAGE.from + (shot.turned ?? 0);
  let turn = middle;
  if (figure === b.live) {
    const time = shot.time ?? b.time;
    const dt = Math.min(STAGE.longest, Math.max(0, time - b.time));
    b.time = time;
    b.seen += dt;
    turn += Math.sin((b.seen / STAGE.sway[1]) * Math.PI * 2) * STAGE.sway[0];
    lay(b, figure, dt);
  } else lay(b, figure, 0);
  look(turn, shot.small === 'face' ? 0.08 : pitchOf(tall), w / h);
  const caps = views!.capsules(figure.id)!;
  const head = shot.small === 'face' && !b.veiled ? headOf(b, caps) : undefined; // (a veil and a vapour have no face)
  if (head) {
    const { x, y, far } = viewOf(frameOf(crowned(b, caps, head), eye, FILL), eye, FILL);
    const off = far * STAGE.face[0];
    shoot(ctx, b, w, h, { x, y: y - STAGE.face[1] * tan * off, far: off });
  }
  if (!head || filled(ctx, w, h) < STAGE.least) shoot(ctx, b, w, h, figure === b.live ? goingRound(b, b.round!, turn, middle) : whole(b, endsOf(b, figure), turn));
  if (!shot.shape) about(ctx, b, w, h, shot.small ? null : caps);
  else if (b.veiled) for (let i = 0; i < STAGE.solid; i++) ctx.drawImage(ctx.canvas, 0, 0);
  clear();
}

/** Takes this view of a body into the page's canvas. */
function shoot(ctx: CanvasRenderingContext2D, b: Body, w: number, h: number, view: View): void {
  const r = showRenderer()!;
  standBefore(view, b.light, b.veiled ?? PAGE);
  develop(r, b, w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(r.domElement, 0, 0);
  if (IN_WATER.has(b.def.id)) drown(ctx, w, h);
  if (b.flown) letGo(ctx, w, h);
}

/** The share of a picture there is something in. */
function filled(ctx: CanvasRenderingContext2D, w: number, h: number): number {
  const { data } = ctx.getImageData(0, 0, w, h);
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 40) n++;
  return n / (w * h);
}
