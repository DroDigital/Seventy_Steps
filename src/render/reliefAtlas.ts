/**
 * 2026-12-20, surface relief (docs/SURFACE_MAPS.md): every relief set the world draws, as the layers of one array texture, one more sampler
 * for the world shader whatever the number of sets. A material asks for the layer of each of its map slots as it is made (`reliefSlot`);
 * the layer is promised at once and made, from the colour's own structure (render/reliefMaps.ts), only while the relief is switched on:
 * switched off, nothing is made and nothing is sent to the GPU but a texel. The array doubles when it is full.
 */
import * as THREE from 'three';
import { SURFACE_RELIEF } from '../data/surfaceRelief';
import { reliefSet } from './reliefMaps';
import { TEXTURE_SIZE, type TextureKind } from './textures';

const LAYER = TEXTURE_SIZE * TEXTURE_SIZE * 4;

function arrayTexture(data: Uint8Array, depth: number): THREE.DataArrayTexture {
  const tex = new THREE.DataArrayTexture(data, TEXTURE_SIZE, TEXTURE_SIZE, depth);
  tex.name = 'relief';
  tex.magFilter = THREE.NearestFilter; // texel-faceted, as the colour is: each lit texel a facet on the colour's own grid
  tex.minFilter = THREE.NearestMipmapNearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.generateMipmaps = true;
  return tex;
}

const blank = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 0]), 1, 1, 1);
blank.name = 'relief:none';
blank.needsUpdate = true;

/** Shared by every world material (worldMaterial.ts `worldUniforms`). */
export const reliefUniforms = {
  uReliefMaps: { value: blank as THREE.DataArrayTexture },
  uReliefOn: { value: new THREE.Vector4(0, 0, ...SURFACE_RELIEF.near) }, // on, the debug view (development builds), the near fade (metres)
};

interface Layer { kind: TextureKind; seed: number; colour: () => Uint8Array; made: boolean }

const layers: Layer[] = [];
const byKey = new Map<string, number>();
let data = new Uint8Array(0);
let texture: THREE.DataArrayTexture | null = null;
let sent = false; // whether the array has gone to the GPU once: until it has, a layer made goes with it whole (three uploads only the layers asked for once any are)
let on = SURFACE_RELIEF.on;

/** What the relief has cost so far: the sets made, the milliseconds each took, the bytes the array holds (with its mips). */
export const reliefStats = { made: 0, ms: [] as number[], bytes: 0, layers: 0 };

function make(i: number): void {
  const l = layers[i];
  if (l.made) return;
  const set = reliefSet(l.kind, l.seed, l.colour());
  if (!set) return;
  put(i, set.data);
  reliefStats.made++;
  reliefStats.ms.push(set.ms);
}

/** Layer `i`'s bytes into the array (grown if it must be) and onto the GPU. */
function put(i: number, bytes: Uint8Array): void {
  const capacity = data.length / LAYER;
  if (i >= capacity) {
    const grown = new Uint8Array(Math.max(16, capacity * 2, 2 ** Math.ceil(Math.log2(i + 1))) * LAYER);
    grown.set(data);
    data = grown;
    texture?.dispose();
    texture = null;
  }
  data.set(bytes, i * LAYER);
  layers[i].made = true;
  if (texture) {
    if (sent) texture.addLayerUpdate(i);
    texture.needsUpdate = true;
  } else {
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

/**
 * The layer of `kind` with `seed` and the slope a byte of 1 means there, times the kind's strength; or null where the kind takes no relief.
 * `colour` gives the texture's own pixels, read only when the set is made.
 */
export function reliefSlot(kind: TextureKind, seed: number, colour: () => Uint8Array): readonly [layer: number, scale: number] | null {
  const tune = SURFACE_RELIEF.kinds[kind];
  if (!tune) return null;
  const key = `${kind}:${seed}`;
  let i = byKey.get(key);
  if (i === undefined) {
    i = layers.length;
    layers.push({ kind, seed, colour, made: false });
    byKey.set(key, i);
    reliefStats.layers = layers.length;
  }
  if (on) make(i);
  return [i, tune.range * tune.strength];
}

/** A layer of bytes made elsewhere (a WebGL fixture's studs: tests/renderRelief.ts), and its slot, as `reliefSlot` gives one. */
export function reliefLayerFrom(key: string, bytes: Uint8Array, scale: number): readonly [layer: number, scale: number] {
  let i = byKey.get(key);
  if (i === undefined) {
    i = layers.length;
    layers.push({ kind: 'stone', seed: 0, colour: () => new Uint8Array(0), made: true });
    byKey.set(key, i);
  }
  put(i, bytes);
  return [i, scale];
}

/** Switch the relief on or off for every world material at once; on, the sets promised so far are made now. */
export function setRelief(value: boolean): void {
  on = value;
  if (on) for (let i = 0; i < layers.length; i++) make(i);
  reliefUniforms.uReliefOn.value.x = on ? 1 : 0;
}

export function reliefIsOn(): boolean {
  return on;
}

/** Development builds only (ui/debugHooks.ts): what the world shader shows of the relief. */
export const RELIEF_VIEWS = ['full', 'normals only', 'cavity only', 'height', 'cavity', 'normals'] as const;
export function setReliefView(view: number): void {
  reliefUniforms.uReliefOn.value.y = view;
}

setRelief(on);
