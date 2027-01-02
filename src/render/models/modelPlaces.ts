/**
 * Places on a creature's own skin (2026-12-28; docs/LANTERN.md "What petrol's light does to a foe"): a point of its model's mesh and the bones that carry it, so that what is laid there
 * lies on the skin whatever the body does. The capsules its blows are measured against (modelParts.ts) will not do for this: they are as round as barrels, and a flame laid on them stood a
 * hand's breadth off a great body's shoulder. Pure: no Three.js.
 */
import type { V3 } from '../../core/geom';
import type { Posed } from './bodyPoints';
import type { CreatureModel, ModelLod } from './modelFormat';
import { morphOffsets } from './modelMorphs';
import { hiddenBy, pointOn } from './modelPose';

/** A place on a body's skin: a vertex of its model as drawn near, and of a swarm which of those that bite (0: the one that leads them). */
export interface Spot { model: CreatureModel; vertex: number; member: number }

const FACES = 0.2; // how far a place must be turned to a light to be lit by it: the cosine of 78 degrees
const TRIES = 160; // places looked at to find one near where it is wanted
const ALIKE = 0.25; // how far two places' skins are turned the same way, for one to be beside the other and not behind it

const carried = { x: 0, y: 0, z: 0 };

const matsOf = (p: Posed, member: number): Float32Array => (member ? p.pack?.[member - 1] ?? p.mats : p.mats);

const shapes = new WeakMap<CreatureModel, readonly Float32Array[]>();

/** What each shape of a soft body moves each vertex of its nearest level by. */
function shapesOf(model: CreatureModel): readonly Float32Array[] {
  let own = shapes.get(model);
  if (!own) shapes.set(model, (own = morphOffsets(model, 0)));
  return own;
}

/** Where vertex `v` of its nearest level is now: a soft body's shapes, and then each of its bones' word, by its weight. */
function vertexAt(p: Posed, v: number, member: number): V3 {
  const [lod, mats] = [p.model.lods[0]!, matsOf(p, member)];
  const rest: [number, number, number] = [lod.pos[v * 3]!, lod.pos[v * 3 + 1]!, lod.pos[v * 3 + 2]!];
  if (p.morph) {
    shapesOf(p.model).forEach((by, k) => {
      const much = p.morph![k]!;
      if (!much) return;
      for (let i = 0; i < 3; i++) rest[i]! += much * by[v * 3 + i]!;
    });
  }
  const out = { x: 0, y: 0, z: 0 };
  for (let k = v * 4; k < v * 4 + 4; k++) {
    const share = lod.weights[k]! / 255;
    if (!share) continue;
    pointOn(mats, 0, lod.bones[k]!, rest, carried);
    out.x += carried.x * share;
    out.y += carried.y * share;
    out.z += carried.z * share;
  }
  return out;
}

/** The bone that carries vertex `v` most. */
export function chiefOf({ bones, weights }: ModelLod, v: number): number {
  let most = v * 4;
  for (let k = most + 1; k < v * 4 + 4; k++) if (weights[k]! > weights[most]!) most = k;
  return bones[most]!;
}

/** The way its skin faces there now, by that bone. */
function facingAt(p: Posed, v: number, member: number): V3 {
  const [lod, mats] = [p.model.lods[0]!, matsOf(p, member)];
  const o = chiefOf(lod, v) * 12, [x, y, z] = [lod.nrm[v * 4]!, lod.nrm[v * 4 + 1]!, lod.nrm[v * 4 + 2]!];
  const way = {
    x: mats[o]! * x + mats[o + 1]! * y + mats[o + 2]! * z,
    y: mats[o + 4]! * x + mats[o + 5]! * y + mats[o + 6]! * z,
    z: mats[o + 8]! * x + mats[o + 9]! * y + mats[o + 10]! * z,
  };
  const l = Math.hypot(way.x, way.y, way.z) || 1;
  return { x: way.x / l, y: way.y / l, z: way.z / l };
}

/**
 * The place on its skin nearest to `to` of a good many, all of them turned to the light at `light`; none, if none is. What a morph can put away (the moon-beast's javelin, Wilbur's feelers) is
 * never chosen: it is mostly not there to be seen, and a flame laid on it burned in the empty air beside the body.
 */
export function litPlace(p: Posed, to: V3, light: V3): Spot | undefined {
  const verts = p.model.lods[0]?.verts ?? 0;
  const members = 1 + (p.pack?.length ?? 0);
  const away = hiddenBy(p.model);
  let best: Spot | undefined, least = Infinity;
  for (let n = 0; n < TRIES && verts; n++) {
    const vertex = Math.floor(Math.random() * verts), member = Math.floor(Math.random() * members);
    if (away[chiefOf(p.model.lods[0]!, vertex)]) continue;
    const at = vertexAt(p, vertex, member), far = Math.hypot(at.x - to.x, at.y - to.y, at.z - to.z);
    if (far >= least) continue;
    const way = facingAt(p, vertex, member), [x, y, z] = [light.x - at.x, light.y - at.y, light.z - at.z];
    if (way.x * x + way.y * y + way.z * z < FACES * Math.hypot(x, y, z)) continue;
    [best, least] = [{ model: p.model, vertex, member }, far];
  }
  return best;
}

/**
 * Another place on the same stretch of its skin and on the same bone, so that the two move as one, about `far` metres off, whichever way; the same one, if there is none. The points are gone
 * through from one of them taken at random, and the first that will do is as good as any: on a great body there are many, and all 26,000 of its points are seldom looked at.
 */
export function placeBeside(p: Posed, spot: Spot, far: number): Spot {
  const lod = p.model.lods[0]!, { pos, nrm, verts } = lod, at = spot.vertex * 3, up = spot.vertex * 4, bone = chiefOf(lod, spot.vertex);
  const [low, high] = [(0.6 * far) / p.scale, (1.4 * far) / p.scale];
  const first = Math.floor(Math.random() * verts);
  for (let n = 0; n < verts; n++) {
    const v = (first + n) % verts;
    const [x, y, z] = [pos[v * 3]! - pos[at]!, pos[v * 3 + 1]! - pos[at + 1]!, pos[v * 3 + 2]! - pos[at + 2]!];
    const d = x * x + y * y + z * z;
    if (d < low * low || d > high * high) continue;
    if (nrm[v * 4]! * nrm[up]! + nrm[v * 4 + 1]! * nrm[up + 1]! + nrm[v * 4 + 2]! * nrm[up + 2]! < ALIKE * 127 * 127 || chiefOf(lod, v) !== bone) continue;
    return { ...spot, vertex: v };
  }
  return { ...spot };
}

/** Where a place is now; nowhere, once the body has changed into another model. */
export const placeNow = (p: Posed, spot: Spot): V3 | undefined => (p.model === spot.model ? vertexAt(p, spot.vertex, spot.member) : undefined);
