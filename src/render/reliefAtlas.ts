/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): every relief set the world draws, as the layers of one array texture, one more sampler
 * for the world shader whatever the number of sets. A material asks for the layer of each of its map slots as it is made (`reliefSlot`);
 * the layer is promised at once and made, from the colour's own structure (render/reliefMaps.ts), only while the relief is switched on:
 * switched off, nothing is made and nothing is sent to the GPU but a texel. The array doubles when it is full.
 * Switched on, a set is made a row at a time within a few milliseconds of each frame (`reliefTick`, main.ts), never all at once on the frame
 * a material is made or the switch is thrown (2026-12-22: under the loading veil it has more of the frame, and what still waits is made before
 * the veil lifts, `reliefFinish`, so the world is not flat for its first seconds); until it is ready its layer is level (slopes 128, cavity 128, form 255: all at the top, so nothing is sunk) and draws as no relief.
 */
import * as THREE from 'three';
import { isScan } from '../data/groundScans';
import { SURFACE_RELIEF } from '../data/surfaceRelief';
import { reliefSteps, type ReliefSet } from './reliefMaps';
import { RELIEF_SIZE, TEXTURE_SIZE, type TextureKind } from './textures';

const LAYER = RELIEF_SIZE * RELIEF_SIZE * 4;

function arrayTexture(data: Uint8Array, depth: number): THREE.DataArrayTexture {
  const tex = new THREE.DataArrayTexture(data, RELIEF_SIZE, RELIEF_SIZE, depth);
  tex.name = 'relief';
  tex.magFilter = THREE.LinearFilter; // for the photographed grounds; what is painted is read at its texels' own middles, each lit texel a facet on the colour's own grid (shaders/relief.ts reliefTexel)
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  return tex;
}

const blank = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1);
blank.name = 'relief:none';
blank.needsUpdate = true;

/** Shared by every world material (worldMaterial.ts `worldUniforms`). */
export const reliefUniforms = {
  uReliefMaps: { value: blank as THREE.DataArrayTexture },
  uReliefOn: { value: new THREE.Vector4(0, 0, ...SURFACE_RELIEF.near) }, // on, the debug view (development builds), the near fade (metres)
};

type Job = Generator<void, Omit<ReliefSet, 'ms'> | null>;
interface Layer { kind: TextureKind; seed: number; colour: () => Uint8Array; made: boolean; queued: boolean; job?: Job; spent: number }

const LEVEL = [128, 128, 128, 255]; // a layer not yet made: no slope, a cavity of exactly 1, the form level at its top (2026-12-21: 0 would sink the whole face by its form's depth)
const layers: Layer[] = [];
const queue: number[] = []; // the layers asked for and not yet made, oldest first
const byKey = new Map<string, number>();
const ahead = new Map<string, Uint8Array>(); // sets made off the page's thread, whose layers nobody has asked for yet
let data = new Uint8Array(0);
let texture: THREE.DataArrayTexture | null = null;
let sent = false; // whether the array has gone to the GPU once: until it has, a layer made goes with it whole (three uploads only the layers asked for once any are)
let on = SURFACE_RELIEF.on;

/** What the relief has cost so far: the sets made, the milliseconds of frames each took, the bytes the array holds (with its mips), the sets waiting. */
export const reliefStats = { made: 0, ms: [] as number[], bytes: 0, layers: 0, pending: 0 };

/** Room in the array for `count` layers, the new ones level, and the array on the GPU (whole, as it is sent the first time). */
function room(count: number): void {
  const capacity = data.length / LAYER;
  if (count > capacity) {
    const grown = new Uint8Array(Math.max(16, capacity * 2, 2 ** Math.ceil(Math.log2(count))) * LAYER);
    grown.set(data);
    for (let o = data.length; o < grown.length; o += 4) grown.set(LEVEL, o);
    data = grown;
    texture?.dispose();
    texture = null;
  }
  if (!texture) {
    texture = arrayTexture(data, data.length / LAYER);
    sent = false;
    texture.onUpdate = () => {
      sent = true;
    };
    texture.needsUpdate = true;
    reliefUniforms.uReliefMaps.value = texture;
  }
  reliefStats.bytes = Math.round(data.length * (4 / 3));
}

/** A set laid in its layer: as it is, or a painted kind's (of TEXTURE_SIZE) with each of its texels four, which one mip down is itself again (shaders/relief.ts reliefTexel reads it there). */
export function layerOf(bytes: Uint8Array): Uint8Array {
  if (bytes.length === LAYER) return bytes;
  const [from, to] = [new Uint32Array(bytes.slice().buffer), new Uint32Array(RELIEF_SIZE * RELIEF_SIZE)];
  for (let y = 0; y < RELIEF_SIZE; y++) for (let x = 0; x < RELIEF_SIZE; x++) to[y * RELIEF_SIZE + x] = from[(y >> 1) * TEXTURE_SIZE + (x >> 1)]!;
  return new Uint8Array(to.buffer);
}

/** Layer `i`'s bytes into the array and onto the GPU. */
function put(i: number, bytes: Uint8Array): void {
  room(i + 1);
  data.set(layerOf(bytes), i * LAYER);
  layers[i].made = true;
  if (sent) texture!.addLayerUpdate(i);
  texture!.needsUpdate = true;
}

/** Layer `i` asked for: given room, level until made, and queued to be made. */
function want(i: number): void {
  const l = layers[i];
  room(i + 1);
  if (l.made || l.queued) return;
  const key = `${l.kind}:${l.seed}`;
  const bytes = ahead.get(key);
  if (bytes) {
    ahead.delete(key);
    return put(i, bytes);
  }
  l.queued = true;
  queue.push(i);
  reliefStats.pending = queue.length;
}

/**
 * The set of `kind` with `seed` as it was made elsewhere (render/madeAhead.ts), kept for the layer it is, and laid in it at once where that waits. One made here first is the same set, and
 * stays; but a photographed ground's (2026-12-31), made before its file was read, is that of the painted one in its place, and gives way as its picture does (worldMaterial.ts `keepTexture`).
 */
export function keepForm(kind: TextureKind, seed: number, bytes: Uint8Array): void {
  const key = `${kind}:${seed}`;
  const i = byKey.get(key);
  const l = i === undefined ? undefined : layers[i];
  if (l?.made) return isScan(kind) ? put(i!, bytes) : undefined;
  if (!l?.queued) return void ahead.set(key, bytes);
  queue.splice(queue.indexOf(i!), 1);
  reliefStats.pending = queue.length;
  [l.queued, l.job] = [false, undefined];
  put(i!, bytes);
}

/** One step of the oldest set waiting; true when a set was finished. */
function step(): boolean {
  const i = queue[0];
  const l = layers[i];
  const start = performance.now();
  l.job ??= reliefSteps(l.kind, l.seed, l.colour());
  const next = l.job.next();
  l.spent += performance.now() - start;
  if (!next.done) return false;
  queue.shift();
  reliefStats.pending = queue.length;
  l.queued = false;
  l.job = undefined;
  if (next.value) {
    put(i, next.value.data);
    reliefStats.made++;
    reliefStats.ms.push(l.spent);
  } else l.made = true;
  return true;
}

/** Makes the sets waiting, a row at a time, until `budget` milliseconds of this frame are spent (main.ts, each frame); the sets finished. */
export function reliefTick(budget: number = SURFACE_RELIEF.budget): number {
  if (!on) return 0;
  const start = performance.now();
  let finished = 0;
  while (queue.length > 0 && performance.now() - start < budget) if (step()) finished++;
  return finished;
}

/** Makes every set waiting now, outside any budget (a test, a still, the end of a wait under the veil); the sets finished. */
export function reliefFinish(): number {
  let finished = 0;
  while (on && queue.length > 0) if (step()) finished++;
  return finished;
}

/** A map slot's relief as the world shader's `uReliefSlot` holds it (one `vec4`). */
export type ReliefSlot = readonly [layer: number, scale: number, deep: number, pool: number];

/**
 * The layer of `kind` with `seed`, the slope a byte of 1 means there, times the kind's strength, how deep its form goes in metres, and the share
 * of the wettest level its hollows hold water to (2026-12-21, the review: data/surfaceRelief.ts `pool`); or null where the kind takes no relief.
 * `colour` gives the texture's own pixels, read only when the set is made.
 */
export function reliefSlot(kind: TextureKind, seed: number, colour: () => Uint8Array): ReliefSlot | null {
  const tune = SURFACE_RELIEF.kinds[kind];
  if (!tune) return null;
  const key = `${kind}:${seed}`;
  let i = byKey.get(key);
  if (i === undefined) {
    i = layers.length;
    layers.push({ kind, seed, colour, made: false, queued: false, spent: 0 });
    byKey.set(key, i);
    reliefStats.layers = layers.length;
  }
  if (on) want(i);
  return [i, tune.range * tune.strength * (isScan(kind) ? -1 : 1), tune.deep, tune.pool ?? 0]; // (below nothing: read smoothly)
}

/** A layer of bytes made elsewhere (a WebGL fixture's studs: tests/renderRelief.ts), and its slot, as `reliefSlot` gives one (its hollows hold water as laid stone's). */
export function reliefLayerFrom(key: string, bytes: Uint8Array, scale: number, deep = 0, pool = 1): ReliefSlot {
  let i = byKey.get(key);
  if (i === undefined) {
    i = layers.length;
    layers.push({ kind: 'stone', seed: 0, colour: () => new Uint8Array(0), made: true, queued: false, spent: 0 });
    byKey.set(key, i);
  }
  put(i, bytes);
  return [i, scale, deep, pool];
}

/** Switch the relief on or off for every world material at once; on, the sets promised so far are queued, to be made over the next frames. */
export function setRelief(value: boolean): void {
  on = value;
  if (on) for (let i = 0; i < layers.length; i++) want(i);
  reliefUniforms.uReliefOn.value.x = on ? 1 : 0;
}

export function reliefIsOn(): boolean {
  return on;
}

let held: boolean | null = null;
/**
 * The relief held one way for the session, over Settings › Display (2026-12-21): `?relief`, `?relief=0`, `window.relief.set` and the debug
 * panel's views all hold it here, so main.ts, which follows the setting each frame unless it is held, does not undo them. Null: the setting decides.
 */
export function holdRelief(value: boolean | null): void {
  held = value;
  if (value !== null) setRelief(value);
}
export const reliefHeld = (): boolean | null => held;

/** Development builds only (ui/debugHooks.ts): what the world shader shows of the relief. */
export const RELIEF_VIEWS = ['full', 'normals only', 'cavity only', 'self-shadow', 'cavity', 'normals'] as const;
export function setReliefView(view: number): void {
  reliefUniforms.uReliefOn.value.y = view;
}

setRelief(on);
