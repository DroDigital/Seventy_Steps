/**
 * The sculpts among the living wonders (2027-01-01; tools/wonders/bake.py; docs/SKIES.md, Part II): Tripo Studio's, in their own pictures, in the creatures' container
 * (render/models/modelFormat.ts). They are read beside the people's and the mounts' as the game loads; a wonder whose sculpt is missing is drawn in its older form, made in code, or not at all.
 */

import * as THREE from 'three';
import { still } from '../../core/jobs';
import type { StandId } from '../../data/stands';
import { parseModel, type CreatureModel, type ModelLod } from '../models/modelFormat';

export const SCULPT_IDS = ['dream_fungi', 'foxfire', 'lamp_flower', 'celebrant', 'gardens'] as const;
/** What is of the Stairs of Slumber and no other place (render/gulf/, docs/SLUMBER.md), each read when it is first wanted. */
export const GULF_SCULPTS = ['slumber_priest_nasht', 'slumber_priest_kaman', 'slumber_sphinx', 'oak_root', 'laughing_wing',
  'hypnos_head', 'temple_front', 'lamp_bearer', 'lamp_sleeper', 'fire_bearer', 'sleep_censer', 'flame_kerb', 'fire_rift', 'stair_titan', 'great_hand', 'adrift_bed', 'adrift_fourposter',
  'dreamer_king', 'dreamer_lady', 'dreamer_clerk', 'gate_oaks',
] as const;
/** And what stands in the plantings (data/stands.ts), each read when the first of it is to be seen (render/planting/stands.ts). */
export type SculptId = (typeof SCULPT_IDS)[number] | (typeof GULF_SCULPTS)[number] | StandId;

/** What the baker tells of each. */
export interface SculptTold {
  picture: { type: string; size: number; bytes: number; at: number };
  /** A cluster's fungi, 0 being the root they stand on: where each has its foot, and how high it stands over that. */
  feet?: readonly (readonly [number, number, number])[];
  tops?: readonly number[];
  /** A flower's petals, in the order of their parts: which ring each is of, how far round (turns), how long, and its middle line: how high its foot is over the flower's middle, how steeply it climbs there and at its tip. */
  petals?: readonly { ring: number; turn: number; long: number; rise: readonly [number, number, number] }[];
  foot?: number; // how far from the middle a petal begins
  /** A bearer's lantern: where its ring hangs from the hand, and the box it fills. */
  ring?: readonly [number, number, number];
  lantern?: readonly [number, number, number, number, number, number];
}

export interface Sculpt {
  id: SculptId;
  height: number;
  /** The nearest first, each with fewer triangles than the last. */
  lods: readonly ModelLod[];
  skin: THREE.Texture;
  told: SculptTold;
}

const read = new Map<SculptId, Sculpt>();
const reading = new Map<SculptId, Promise<void>>(); // those on their way

/** What the drawing asks of a file: one without it is of another make. */
export function sculptTold(id: SculptId, model: CreatureModel): SculptTold {
  const told = model.meta.sculpt as SculptTold | undefined;
  if (model.id !== id || model.plan !== 'sculpt' || !told || !model.lods.length) throw new Error('not one of the sculpts');
  const most = Math.max(...model.lods.map((l) => l.part.reduce((m, p) => Math.max(m, p), 0)));
  if (told.feet && (most >= told.feet.length || told.tops?.length !== told.feet.length)) throw new Error('a point of it is of no fungus');
  if (told.petals && most > told.petals.length) throw new Error('a point of it is of no petal');
  return told;
}

async function skinOf(id: SculptId, model: CreatureModel, { type, bytes, at }: SculptTold['picture']): Promise<THREE.Texture> {
  const image = await createImageBitmap(new Blob([model.slice(at, bytes)], { type }), { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const tex = new THREE.Texture(image);
  tex.name = `sculpt:${id}`;
  tex.flipY = false; // (turned over as it was read)
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

async function readOne(id: SculptId): Promise<void> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}wonders/${id}.s7m`);
    if (!response.ok) throw new Error(String(response.status));
    const bytes = await response.arrayBuffer();
    await still();
    const model = parseModel(bytes);
    const told = sculptTold(id, model);
    read.set(id, { id, height: model.height, lods: model.lods, skin: await skinOf(id, model, told.picture), told });
  } catch (error) {
    console.warn(`No sculpt of the ${id}`, error);
  }
}

/** Reads them: those that have been read are not read again, one on its way is waited for, and one that could not be read, which is told, is tried anew each time it is asked for. */
export async function loadSculpts(ids: readonly SculptId[] = SCULPT_IDS): Promise<void> {
  if (typeof createImageBitmap !== 'function') return;
  await Promise.all(ids.map((id) => {
    if (read.has(id)) return undefined;
    let one = reading.get(id);
    if (!one) reading.set(id, (one = readOne(id).finally(() => reading.delete(id))));
    return one;
  }));
}

export const sculptOf = (id: SculptId): Sculpt | null => read.get(id) ?? null;

/** A level of it as the wonders' shaders read it: `aAo` how open the sky is there, `aOwn` what the baker told of each point (four shares), `aPart` what it is of. */
export function sculptGeometry(l: ModelLod, into: THREE.BufferGeometry = new THREE.BufferGeometry()): THREE.BufferGeometry {
  into.setAttribute('position', new THREE.BufferAttribute(l.pos, 3));
  into.setAttribute('normal', new THREE.BufferAttribute(l.nrm, 4, true));
  into.setAttribute('uv', new THREE.BufferAttribute(l.uv, 2, true));
  into.setAttribute('aAo', new THREE.BufferAttribute(l.ao, 1, true));
  into.setAttribute('aOwn', new THREE.BufferAttribute(l.bones, 4, true));
  into.setAttribute('aPart', new THREE.BufferAttribute(l.part, 1));
  into.setIndex(new THREE.BufferAttribute(l.index, 1));
  return into;
}
