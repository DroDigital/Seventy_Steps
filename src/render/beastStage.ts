/**
 * A creature on the menus' pages as its own model (2026-12-24, asked for: the creatures' 3D models in the journal in place of their drawn
 * frames). It is the body the game draws, drawn by the game's own hand (render/models/modelViews.ts, docs/CREATURE_MODELS.md): that is given a
 * small world of its own to read, with nothing in it but the creature, which stands there, walks a little on the spot and strikes its own
 * blows. So what is bodiless, many or never seen whole is on the page as it is in the dream, and a body made anew is new here too. For the
 * length of a picture the world's light is the page's (a clear one with a breath of the moon in it from the upper left, a violet edge from
 * behind: nothing that stains it) and nothing of the night, its fog, its weather, its shadows or its hues is in it. The eye goes round it, held so that all of it is in the picture whatever it does.
 *
 * A body is read when it is first to be shown and made ready a little at a time, so no page stands still for it. The models' own code is found
 * as the game is built (`import.meta.glob`): where there is none, or a model cannot be read, `modelled` says so and the creature's drawn
 * frames are shown instead (ui/beastView.ts). Render only.
 */

import * as THREE from 'three';
import { createEcs, type Entity } from '../core/ecs';
import { createEventBus } from '../core/events';
import type { Variant } from '../data/registry';
import type { EntityDef } from '../data/schema';
import { createActor } from '../systems/actions';
import { createStores, type Game } from '../systems/components';
import { resolveCreature, toCombatant } from '../systems/creatures';
import type { Look } from './creatureLook';
import { createHalos } from './halos';
import { TONE_GLSL } from './shaders/tone';
import { showRenderer } from './showRenderer';
import { softenVeils, VEIL_THERE } from './softVeils';
import { worldUniforms } from './worldMaterial';

/* What is asked of the models' own code. */
interface Clip { readonly frames: number; readonly stride: number }
interface Model {
  readonly plan: string; // `form`: a body of nothing but veils
  readonly height: number;
  readonly meta: { readonly form?: { readonly light?: readonly unknown[] } };
  readonly clips: ReadonlyMap<string, Clip>;
  readonly borrows: Readonly<Record<string, string>>;
  readonly parts: readonly { readonly name: string; readonly capsules: readonly unknown[] }[];
}
interface Views {
  begin(time: number, camera: THREE.Camera): void;
  draw(d: object): boolean;
  end(): void;
  capsules(id: Entity): Float32Array | undefined;
  head(id: Entity): Readonly<{ x: number; y: number; z: number }> | undefined; // its crown
  readonly pins: Map<Entity, { clip: string; frame: number }>;
}
type Halo = (x: number, y: number, z: number, radius: number, rgb: ArrayLike<number>, gain: number) => void;
interface Drawing { createModelViews(scene: THREE.Scene, g: Game, halo: Halo): Views }
interface Loading { loadCreatureModels(assets: readonly string[]): Promise<void>; loadedModel(asset: string): Model | undefined }
interface Switch { MODELS: { on: boolean; all: boolean; detail: number; volumes: boolean } }
interface Assets { assetAt(def: EntityDef): string | undefined }
interface Steps { MODEL_STEPS: { own: Set<Entity>; last: { id: Entity }[] } }
interface Marks { MODEL_MARKS: { last: { id: Entity }[] } }

const FOUND = import.meta.glob<unknown>(['./models/modelViews.ts', './models/modelLoad.ts', './models/modelSwitch.ts', './models/modelSteps.ts', './models/modelMarks.ts', '../data/modelAssets.ts'], { eager: true });
const part = <T>(name: string): T | undefined => Object.entries(FOUND).find(([path]) => path.endsWith(`/${name}.ts`))?.[1] as T | undefined;
const drawing = part<Drawing>('modelViews');
const loading = part<Loading>('modelLoad');
const models = part<Switch>('modelSwitch')?.MODELS;
const assets = part<Assets>('modelAssets');
const steps = part<Steps>('modelSteps')?.MODEL_STEPS;
const marks = part<Marks>('modelMarks')?.MODEL_MARKS;

const STAGE = {
  lens: 18, // degrees: a long one, so a head held toward the eye is not drawn out of its size
  fill: 0.92, // the share of the picture the body takes, at the widest it goes
  face: [1.1, 0.16] as const, // how much more than its head's own parts is in the picture of a face, and by what share of half its height the head stands over the middle
  from: 0.42, // radians: the side it is first seen from, a little to its left
  sway: [0.5, 15] as const, // how far the eye goes round it to either side, and seconds to and fro
  pitch: [0.17, 0.02, 14] as const, // radians the eye looks down on a small body, and on one so many metres tall
  hold: [11, 0.3] as const, // how fast the eye draws back from a body that opens out, and comes in on one that closes, 1/s
  kept: 4, // bodies whose skins stay with the renderer
  light: [0.27, 0.6, 0.55, 2.4] as const, // how bright a body is, by its own picture, that is shown in the page's light as it is, how far another is made up for, and between what shares...
  bright: [0.97, 0.7] as const, // ...and how bright its brightest parts may come of it: all but so much of it is under this (a pale face over a black coat is no more of it than that, and it is what is looked at)
  eyes: [0.03, 0.34] as const, // how wide the glow about its eyes is, as a share of its height, and how bright
  settle: 36, // steps its cloth and its tails hang before it is first seen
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
  gauge: 96, // pixels across the picture it is measured in
  nearer: 0.6, // how much nearer to the eye than its middle what it spreads past its volumes may come, as a share of how far it does: a wing
  specks: 0.004, // the share of its picture that may lie outside of what is measured
  spare: 0.05, // heights of a body left about it at the least, for what it does that it did not as it was measured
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

/** What it does on the page, one thing after another, for how many seconds: a `strike` lasts as long as the blow. */
const ACTS: readonly (readonly ['stand' | 'walk' | 'strike', number])[] = [['stand', 4.2], ['walk', 4], ['stand', 2.4], ['strike', 0], ['stand', 3.4], ['strike', 0]];

type Edges = readonly [left: number, right: number, foot: number, head: number];
interface Body {
  readonly key: string;
  readonly id: Entity;
  readonly def: EntityDef;
  readonly variant: Variant | undefined;
  readonly asset: string;
  readonly blows: string[]; // its own, those its model has
  state: 'known' | 'making' | 'ready' | 'none';
  asked: number; // when it was last wanted while it could not be shown yet, ms
  leaf: boolean; // ...and whether as the picture of a page, not as a face in a list
  calm: boolean; // it stands, and what hangs from it hangs still
  time: number; // the page's own seconds as it was last drawn
  clock: number; // its own
  act: number; // which of ACTS, counted on
  into: number; // seconds into it
  at: number; // metres it has walked
  seen: number; // seconds it has been shown
  light: number; // how much of the page's light it is shown in...
  black: number; // ...and how much it would be given for its darkness alone, by which there is a light behind it
  veiled: PageLight | null; // the light it is shown in where it is only partly there: veils, a vapour, a jelly
  fine: boolean; // it has veils to it: it is drawn finer than the rest
  shown: number; // the share of its own light it is shown by
  astray: ReadonlySet<number>; // those of its volumes that fly about it (a sheet of music in the wind): not of its picture
  beyond: Edges[]; // how far past its parts' volumes it is seen (or short of them), by the quarter it is seen from
  held: Float32Array | null; // the picture's edges about it, metres from where it stands, and how far off the eye is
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
let views: Views | null = null;
let clock = 1; // the seconds of the body on the stage: each has its own (by another's, the tail of one that is being made ready flies apart)
let tall = 1; // the height of the body that is being drawn, metres
let laid: Body | null = null; // the one laid last: where a body's parts are is told a picture late, and by then of whichever was laid before it

/* The world's light and weather for the length of a picture. */
const slots = (worldUniforms.uLamps.value as THREE.Vector4[]).length;
const lamps = Array.from({ length: slots }, () => new THREE.Vector4());
const lampColours = Array.from({ length: slots }, () => new THREE.Vector3());
const NONE = new THREE.Vector4();
const NONES = Array.from({ length: slots }, () => NONE);
const LIGHT = {
  uTime: 0, uRes: new THREE.Vector2(1, 1), uSnap: 0, uAffine: 0, uDisplace: 0, uMind: 0, uMarkCharacters: 0, uClipY: -1e9, uCamPos: camera.position,
  uLightDir: new THREE.Vector3(), uLightColor: new THREE.Vector3(), uAmbient: new THREE.Vector3(), uGlowColor: new THREE.Vector3(), uFill: new THREE.Vector3(),
  uLanternPos: new THREE.Vector3(), uLanternColor: new THREE.Vector3(), uLanternRange: 1, uLanternDecay: 0, uCharacterLight: 1, uEyeRange: new THREE.Vector2(1e5, 2e5),
  uLamps: lamps, uLampColors: lampColours, uLampWindows: NONES, uLampPlane: NONES, uLampSlot: Array.from({ length: slots }, () => -1), uLSMap: [null, null, null],
  uSpriteWarm: 1, uFogNear: 1e5, uFogFar: 2e5, uFogAmount: 0, uFogColor: new THREE.Vector3(0.3, 0.22, 0.62), // (the fog's colour is what its edges take of the sky)
  uWet: 0, uDamp: 0, uSoak: 0, uCoatA: NONE, uEmber: new THREE.Vector3(), uTwitch: NONE, uGradeShare: 0,
  uShadow: NONE, uShadowMap: null, uShadowFar: NONE, uShadowFarMap: null, uLShadow: NONE, uLShadowMap: null, uLSlab: NONE, uReflect: null, uReflectOn: 0, uMirrorMap: null, uMirrorOn: 0,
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
const edges = new Float32Array(5);
const EXACTLY: Edges = [0, 0, 0, 0];

/** Turns the eye's axes to `turn` about the body and `pitch` down on it. */
function look(turn: number, pitch: number): void {
  toward.set(Math.sin(turn) * Math.cos(pitch), Math.sin(pitch), Math.cos(turn) * Math.cos(pitch));
  right.set(Math.cos(turn), 0, -Math.sin(turn));
  up.crossVectors(toward, right);
}

const pitchOf = (height: number): number => STAGE.pitch[0] + (STAGE.pitch[1] - STAGE.pitch[0]) * Math.min(1, height / STAGE.pitch[2]);

/** Each end of a body's capsules (seven numbers each) as the eye has it, but for those `only` leaves out. */
function eachEnd(caps: Float32Array, z: number, only: ((i: number) => boolean) | undefined, then: (x: number, y: number, deep: number, r: number, i: number) => void): void {
  for (let i = 0; i < caps.length; i += 7) {
    if (only && !only(i / 7)) continue;
    for (const o of [i, i + 3]) {
      way.set(caps[o]!, caps[o + 1]!, caps[o + 2]! - z);
      then(way.dot(right), way.dot(up), way.dot(toward), caps[i + 6]!, i / 7);
    }
  }
}

/** The edges of what is to be seen of a body, as the eye has it, and how far off the eye must be for all of it; `beyond`: how far past its capsules it goes, `more`: how much more than that is to be in the picture, `lowest`: how far down there is something to be seen. */
function edgesOf(caps: Float32Array, z: number, aspect: number, beyond: Edges, more = 1, only?: (i: number) => boolean, lowest = -Infinity): Float32Array {
  edges.set([Infinity, -Infinity, Infinity, -Infinity, 0]);
  eachEnd(caps, z, only, (x, y, _, r) => {
    edges[0] = Math.min(edges[0]!, x - r);
    edges[1] = Math.max(edges[1]!, x + r);
    edges[2] = Math.min(edges[2]!, y - r);
    edges[3] = Math.max(edges[3]!, y + r);
  });
  const spare = beyond === EXACTLY ? 0 : STAGE.spare * tall;
  beyond.forEach((by, i) => (edges[i]! += i % 2 ? Math.max(by, spare) : Math.min(by, -spare)));
  edges[2] = Math.max(edges[2]!, lowest);
  const [cx, cy] = [(edges[0]! + edges[1]!) / 2, (edges[2]! + edges[3]!) / 2];
  const [wide, high] = [((edges[1]! - edges[0]!) / 2) * more, ((edges[3]! - edges[2]!) / 2) * more];
  const off = (x: number, y: number): number => Math.max(x / (tan * aspect), y / tan) / STAGE.fill;
  edges[4] = off(wide, high) + STAGE.nearer * Math.max(0, -beyond[0], beyond[1]);
  eachEnd(caps, z, only, (x, y, deep, r) => (edges[4] = Math.max(edges[4]!, deep + off(Math.min(wide, Math.abs(x - cx) + r), Math.min(high, Math.abs(y - cy) + r)))));
  return edges;
}

/** Stands the eye, and the page's lights with it, before what lies within `e` about a body that has come `z` metres. */
function standBefore(e: ArrayLike<number>, z: number, aspect: number, light: number, page = PAGE): void {
  const far = e[4]!;
  focus.set(0, 0, z).addScaledVector(right, (e[0]! + e[1]!) / 2).addScaledVector(up, (e[2]! + e[3]!) / 2);
  camera.position.copy(focus).addScaledVector(toward, far);
  camera.quaternion.setFromRotationMatrix(basis.makeBasis(right, up, toward));
  camera.aspect = aspect;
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
  if (!drawing || !loading || !assets || !models?.on) return null;
  const known = bodies.get(key);
  if (known) return known;
  const [id, variant] = key.split('#') as [string, Variant | undefined];
  const def = resolveCreature(id, variant);
  const asset = def && assets.assetAt(def);
  if (!def || !asset || !showRenderer()) return null;
  const b: Body = { key, id: ID + bodies.size, def, variant, asset, blows: [], state: 'known', asked: 0, leaf: false, calm: false, time: 0, clock: 1, act: 0, into: 0, at: 0, seen: 0, light: 1, black: 1, veiled: null, fine: false, shown: 1, astray: new Set(), beyond: [], held: null };
  bodies.set(key, b);
  return b;
}

/* Bodies are made ready one at a time, a little to a frame: of those that are wanted now, a page's own picture first, then the faces of a list from its top. */
let busy = false;
let begun = 0; // when this frame's share of it began

function ask(b: Body, leaf: boolean): void {
  [b.asked, b.leaf] = [performance.now(), leaf];
  if (!busy) void makeAll();
}

async function makeAll(): Promise<void> {
  busy = true;
  for (;;) {
    const wanted = [...bodies.values()].filter((b) => b.state === 'known' && performance.now() - b.asked < STAGE.lately);
    const b = wanted.filter((w) => w.leaf).sort((x, y) => y.asked - x.asked)[0] ?? wanted[0];
    if (!b) break;
    b.state = 'making';
    try {
      b.state = (await make(b)) ? 'ready' : 'none';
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
  await loading!.loadCreatureModels([b.asset]);
  const model = loading!.loadedModel(b.asset);
  if (!model) return false;
  const moves = toCombatant(b.def, b.variant).moves;
  world.ecs.c.actor.set(b.id, createActor(moves));
  b.blows.push(...b.def.behavior.attacks.filter((a) => moves[a] && (model.clips.has(a) || model.clips.has(model.borrows[a] ?? ''))));
  await rest();
  const before = new Set(scene.children);
  lay(b, 0, true);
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
    lay(b, STAGE.step, true);
  }
  b.calm = true;
  return measure(b, r, model.height);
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

/** Lets a body stand until all that hangs from it hangs still, if it did not. */
function settle(b: Body): void {
  for (let i = b.calm ? STAGE.settle : 0; i < STAGE.settle; i++) lay(b, STAGE.step, true);
  b.calm = true;
}

/** Has the models' own hand draw the body as it is after `dt` more seconds; `still`: standing, held at one moment. */
function lay(b: Body, dt: number, still: boolean): void {
  for (; dt > STAGE.step * 1.01; dt -= STAGE.step) lay(b, STAGE.step, still);
  if (laid !== b) {
    laid = b;
    lay(b, 0, still);
  }
  views ??= first();
  const model = loading!.loadedModel(b.asset)!;
  tall = model.height;
  clock = b.clock += dt;
  world.ecs.c.actor.get(b.id)!.move = null;
  if (still) views.pins.set(b.id, { clip: 'idle', frame: 0 });
  else {
    b.calm = false;
    views.pins.delete(b.id);
    act(b, model, dt);
  }
  const was = { ...models! };
  Object.assign(models!, { all: true, detail: 1e4, volumes: true }); // every creature's, at its finest, and where its parts are
  try {
    halos.begin();
    views.begin(clock, camera);
    views.draw({ id: b.id, cid: b.def.id, variant: b.variant, def: b.def, look: LOOK, x: 0, y: 0, z: b.at, yaw: 0, alpha: 0, flash: 0, weird: 0, sky: 0, realm: PLAIN, out: 1, wade: 0, voice: 0 });
    views.end();
    halos.end();
  } finally {
    Object.assign(models!, was);
  }
  for (const o of scene.children) for (const of of ['uNightSky', 'uNightMoon']) ((o as THREE.Mesh).material as THREE.ShaderMaterial).uniforms?.[of]?.value.set(0, 0, 0); // (a great one takes more of the night's sky than the rest: there is none here)
  steps?.own.delete(b.id); // what its feet and its cries tell is told to the page, not to the world behind it
  for (const told of [steps, marks]) if (told) told.last = told.last.filter((s) => s.id < ID);
}

/** Nothing is drawn: the bodies on the stage are not in the light of the game's own moon and lamps either. */
function clear(): void {
  views!.begin(clock, camera);
  views!.end();
}

/** The models' own drawing over the stage, with no body made that is not asked for. */
function first(): Views {
  const on = models!.on;
  models!.on = false;
  try {
    return drawing!.createModelViews(scene, world, (x, y, z, radius, rgb, gain) => void (radius < STAGE.heart ? halos.put(x, y, z, STAGE.eyes[0] * tall + radius, rgb, STAGE.eyes[1]) : halos.put(x, y, z, radius, rgb, gain)));
  } finally {
    models!.on = on;
  }
}

/** Goes on with what it does. */
function act(b: Body, model: Model, dt: number): void {
  const actor = world.ecs.c.actor.get(b.id)!;
  const walk = model.clips.get('walk');
  const walks = !!walk?.stride && b.def.stats.speed > 0;
  b.into += dt;
  for (;;) {
    const [does, seconds] = ACTS[b.act % ACTS.length]!;
    const blow = does === 'strike' ? b.blows[(Math.floor(b.act / ACTS.length) * 2 + (b.act % ACTS.length > 3 ? 1 : 0)) % (b.blows.length || 1)] : undefined;
    const lasts = does === 'strike' ? (blow ? actor.moves[blow]!.frames / 60 : 0) : does === 'walk' && !walks ? 0 : seconds;
    if (b.into >= lasts) {
      b.into -= lasts;
      b.act++;
      continue;
    }
    if (blow) [actor.move, actor.frame] = [blow, b.into * 60];
    else if (does === 'walk') b.at += Math.min(1.5, (walk!.stride * 60) / walk!.frames) * dt;
    return;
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

/** How bright a body is on the whole, by how many texels of its picture are how bright. */
const meanOf = (texels: Uint32Array): number => texels.reduce((a, n, i) => a + n * i, 0) / Math.max(1, texels.reduce((a, n) => a + n, 0)) / 255;

/** The share of a body that is there where it is seen: what is only partly there is drawn by the game as dots, with nothing between one and the next. */
function thereOf(texels: Uint8Array, n: number): number {
  const at = (x: number, y: number): boolean => texels[(y * n + x) * 4 + 3]! >= 40;
  let [dots, gaps] = [0, 0];
  for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
    if (at(x, y)) dots++;
    else if ((at(x - 1, y) && at(x + 1, y)) || (at(x, y - 1) && at(x, y + 1))) gaps++;
  }
  return dots / Math.max(1, dots + gaps);
}

/** The first and the last place where there is something, but for the few specks that fly about it (a sheet of music in the wind, a mote). */
function mostOf(counts: Uint32Array): readonly [number, number] {
  const few = counts.reduce((a, n) => a + n, 0) * STAGE.specks;
  let [first, last, below, above] = [0, counts.length - 1, 0, 0];
  while (first <= last && (below += counts[first]!) <= few) first++;
  while (last >= first && (above += counts[last]!) <= few) last--;
  return first > last ? [0, -1] : [first, last];
}

/** Measures a body once from the four sides, in a small picture of it: its volumes are what can be struck, and neither its hair, its wings and its wind nor what is only seen through a window. False where there is nothing of it to be seen, or its parts are flung about (a clip gone wrong): its drawn frames are shown then. */
async function measure(b: Body, r: THREE.WebGLRenderer, height: number): Promise<boolean> {
  const n: number = STAGE.gauge;
  const target = new THREE.WebGLRenderTarget(n, n);
  const texels = new Uint8Array(n * n * 4);
  const boxes: Edges[] = [];
  const astray = new Set<number>();
  let caps = new Float32Array();
  for (let quarter = 0; quarter < 4; quarter++) {
    await rest();
    lay(b, 0, true);
    caps = views!.capsules(b.id)!.slice();
    look(STAGE.from + (quarter * Math.PI) / 2, pitchOf(height));
    const box = seenIn(b, r, target, texels, edgesOf(caps, b.at, 1, EXACTLY).slice(), height, quarter === 0);
    r.setRenderTarget(null);
    clear();
    if (!box) break;
    boxes.push(box);
    eachEnd(caps, b.at, undefined, (x, y, _, radius, i) => {
      if (x + radius < box[0] || x - radius > box[1] || y + radius < box[2] || y - radius > box[3]) astray.add(i);
    });
  }
  target.dispose();
  if (boxes.length < 4) return false;
  if (astray.size * 7 < caps.length) b.astray = astray;
  boxes.forEach((box, quarter) => {
    look(STAGE.from + (quarter * Math.PI) / 2, pitchOf(height));
    const own = edgesOf(caps, b.at, 1, EXACTLY, 1, ownOf(b));
    b.beyond.push([box[0] - own[0]!, box[1] - own[1]!, box[2] - own[2]!, box[3] - own[3]!]);
  });
  return true;
}

/** The edges of what is seen of a body whose volumes have the edges `own`: looked at from further off until all of it is in the picture. */
function seenIn(b: Body, r: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget, texels: Uint8Array, own: Float32Array, height: number, lights: boolean): Edges | null {
  const n = target.width;
  let found: Edges | null = null;
  if (own[3]! - own[2]! > height * STAGE.flung) return null;
  for (let wide = 0.6; wide < 6; wide *= 2.6) {
    const grown = own.slice();
    const by = wide * Math.max(own[1]! - own[0]!, own[3]! - own[2]!, height);
    for (let i = 0; i < 4; i++) grown[i]! += i % 2 ? by : -by;
    grown[4] = Math.max((grown[1]! - grown[0]!) / 2, (grown[3]! - grown[2]!) / 2) / tan;
    standBefore(grown, b.at, 1, 1);
    r.setRenderTarget(target);
    underPageLight(() => r.render(scene, camera));
    r.readRenderTargetPixels(target, 0, 0, n, n, texels);
    const [across, upward, shine] = [new Uint32Array(n), new Uint32Array(n), new Uint32Array(256)];
    for (let i = 0; i < n * n; i++) {
      if (texels[i * 4 + 3]! < 40) continue;
      across[i % n]!++;
      upward[Math.floor(i / n)]!++;
      shine[Math.round(0.2126 * texels[i * 4]! + 0.7152 * texels[i * 4 + 1]! + 0.0722 * texels[i * 4 + 2]!)]!++;
    }
    const [[x0, x1], [y0, y1]] = [mostOf(across), mostOf(upward)];
    if (x1 < 0) return found;
    if (lights) {
      const there = thereOf(texels, n);
      [b.light, b.black] = lightFor(shine, there);
      const { plan, meta } = loading!.loadedModel(b.asset)!;
      if (there < STAGE.veiled) b.veiled = plan === 'form' && !meta.form?.light?.length ? MOONLIT : SEEN_THROUGH;
      if (b.veiled === MOONLIT) [b.light, b.black] = [b.light * STAGE.shines, b.black * STAGE.shines];
      if (b.veiled && meanOf(shine) > STAGE.burns[0]) b.shown = STAGE.burns[1];
    }
    const span = tan * grown[4]!; // metres from the middle of the picture to its edge
    const [cx, cy] = [(grown[0]! + grown[1]!) / 2, (grown[2]! + grown[3]!) / 2];
    const at = (middle: number, px: number): number => middle + ((px / n) * 2 - 1) * span;
    found = [at(cx, x0), at(cx, x1 + 1), at(cy, y0), at(cy, y1 + 1)];
    if (x0 > 0 && y0 > 0 && x1 < n - 1 && y1 < n - 1) break;
  }
  return found;
}

/** Those of a body's volumes that are of its picture. */
const ownOf = (b: Body) => (i: number): boolean => !b.astray.has(i);

/** How far past its volumes a body is seen from `turn` about it: between the two quarters it lies between. */
function beyondAt(b: Body, turn: number): Edges {
  const q = ((((turn - STAGE.from) / (Math.PI / 2)) % 4) + 4) % 4;
  const [a, c, k] = [b.beyond[Math.floor(q) % 4]!, b.beyond[Math.ceil(q) % 4]!, q % 1];
  return [0, 1, 2, 3].map((i) => a[i]! + (c[i]! - a[i]!) * k) as unknown as Edges;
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
function drown(ctx: CanvasRenderingContext2D, b: Body, w: number, h: number): void {
  way.set(0, 0, b.at).project(camera);
  const [from, to] = [((1 - way.y) / 2 - STAGE.water) * h, ((1 - way.y) / 2) * h];
  const deep = ctx.createLinearGradient(0, from, 0, to);
  for (const [at, a] of [[0, 0], [0.5, 0.45], [0.85, 0.94], [1, 1]] as const) deep.addColorStop(at, `rgba(0,0,0,${a})`);
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = deep;
  ctx.fillRect(0, from, w, h - from);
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
    }
  }
}

const IN_WATER: ReadonlySet<string> = new Set(['martins_beach_horror']); // met in the sea, out of which it rears
const HEAD = /^(head|face|crown|jaws?|hood|snout|muzzle|beak|eyes|brow|skull|mask|horn)/;

/** Which of a body's capsules are its head, or nothing where it has none to speak of. */
function headOf(b: Body, caps: Float32Array): ((i: number) => boolean) | undefined {
  const names = loading!.loadedModel(b.asset)!.parts.flatMap((p) => p.capsules.map(() => p.name));
  if (names.length * 7 !== caps.length || !names.some((n) => HEAD.test(n))) return undefined; // (a swarm's are its members')
  return (i) => HEAD.test(names[i]!);
}

/** The same with one more over its `head`, as high as its crown is: what can be struck may end under it. */
function crowned(b: Body, caps: Float32Array, head: (i: number) => boolean): Float32Array {
  const top = views!.head(b.id);
  if (!top) return caps;
  let [x, z, n] = [0, 0, 0];
  for (let i = 0; i < caps.length; i += 7) if (head(i / 7)) [x, z, n] = [x + caps[i]! + caps[i + 3]!, z + caps[i + 2]! + caps[i + 5]!, n + 2];
  const all = new Float32Array(caps.length + 7);
  all.set(caps);
  for (const at of [0, 3]) all.set([x / n, top.y, z / n], caps.length + at);
  return all;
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
}

/** Draws a creature as its model into a canvas `w` by `h` of its pixels. False while it is being made ready, or where it has none (`modelled` says). */
export function paintModel(ctx: CanvasRenderingContext2D, key: string, w: number, h: number, shot: Shot = {}): boolean {
  const b = bodyOf(key);
  if (!b || b.state === 'none') return false;
  if (b.state !== 'ready') return ask(b, !shot.small), false;
  const still = shot.still || !!shot.small;
  const time = shot.time ?? b.time;
  const dt = still ? 0 : Math.min(STAGE.longest, Math.max(0, time - b.time));
  if (!shot.small) b.time = time;
  const turn = STAGE.from + (shot.turned ?? 0) + (still ? 0 : Math.sin((b.seen / STAGE.sway[1]) * Math.PI * 2) * STAGE.sway[0]);
  look(turn, shot.small === 'face' ? 0.08 : pitchOf(loading!.loadedModel(b.asset)!.height));
  if (still) settle(b);
  else if (b.calm) lay(b, 0, false); // (and it was standing in the last)
  lay(b, dt, still);
  b.seen += dt;
  const caps = views!.capsules(b.id)!;
  const whole = (): Float32Array => edgesOf(caps, b.at, w / h, beyondAt(b, turn), b.veiled ? STAGE.roomy : 1, ownOf(b), IN_WATER.has(b.def.id) ? 0 : undefined);
  if (!shot.small) shoot(ctx, b, w, h, hold(b, whole(), dt, still));
  else if (shot.small === 'whole') shoot(ctx, b, w, h, whole());
  else {
    const head = b.veiled ? undefined : headOf(b, caps); // (a veil and a vapour have no face)
    if (head) {
      const e = edgesOf(crowned(b, caps, head), b.at, w / h, EXACTLY, STAGE.face[0], (i) => i * 7 === caps.length || head(i));
      for (const i of [2, 3]) e[i]! -= STAGE.face[1] * tan * e[4]!;
      shoot(ctx, b, w, h, e);
    }
    if (!head || filled(ctx, w, h) < STAGE.least) shoot(ctx, b, w, h, whole());
  }
  if (!shot.shape) about(ctx, b, w, h, shot.small ? null : caps);
  else if (b.veiled) for (let i = 0; i < STAGE.solid; i++) ctx.drawImage(ctx.canvas, 0, 0);
  clear();
  keep(b);
  return true;
}

/** The picture's edges about a body, eased from where they were: out quickly where it opens out, at once where it would else be cut off, and in again slowly. */
function hold(b: Body, now: Float32Array, dt: number, still: boolean): Float32Array {
  if (still || !b.held) return (b.held = now.slice());
  const room = STAGE.spare * tall;
  for (let i = 0; i < 5; i++) {
    const out = i === 0 || i === 2 ? -1 : 1;
    const wider = (now[i]! - b.held[i]!) * out > 0;
    const eased = b.held[i]! + (now[i]! - b.held[i]!) * (1 - Math.exp(-dt * STAGE.hold[wider ? 0 : 1]));
    b.held[i] = out * Math.max(eased * out, now[i]! * out - (i < 4 ? room : room / tan));
  }
  return b.held;
}

/** Takes the picture of what lies within `e` into the page's canvas. */
function shoot(ctx: CanvasRenderingContext2D, b: Body, w: number, h: number, e: ArrayLike<number>): void {
  const r = showRenderer()!;
  standBefore(e, b.at, w / h, b.light, b.veiled ?? PAGE);
  develop(r, b, w, h);
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(r.domElement, 0, 0);
  if (IN_WATER.has(b.def.id)) drown(ctx, b, w, h);
}

/** The share of a picture there is something in. */
function filled(ctx: CanvasRenderingContext2D, w: number, h: number): number {
  const { data } = ctx.getImageData(0, 0, w, h);
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i]! > 40) n++;
  return n / (w * h);
}
