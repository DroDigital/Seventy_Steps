/**
 * Where on a creature's body its blows are struck and its casts leave, in the world, as it is drawn this frame (docs/FX_FIDELITY.md): the
 * limbs that strike in the blow it is in (models/modelStrikers.ts), the point what it looses leaves by, and any anchor or bone by its name
 * (a cue of its change of phase: render/bossPhaseFx.ts). Nothing for a creature drawn as its picture, or not drawn. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Entity } from '../../core/ecs';
import type { MoveDef } from '../../data/moves';
import type { CreatureModel } from './modelFormat';
import { litPlace, placeBeside, placeNow, type Spot } from './modelPlaces';
import { pointOn } from './modelPose';
import { sourceOf, strikersOf } from './modelStrikers';

/**
 * A body as last drawn: its model, its bones' matrices (from 0) and its size against the model's. `pack`: of a swarm, the others that bite with the one that leads it, each as its own matrices.
 * `morph`: how far each of a soft body's shapes has it (modelMorphs.ts): a shoggoth that sinks down does it by these, and its bones stay where they were.
 */
export interface Posed { model: CreatureModel; mats: Float32Array; scale: number; pack?: readonly Float32Array[]; morph?: Float32Array }

export interface Limb { name: string; tip: V3; base: V3 }

export interface BodyPoints {
  /** What of body `id` strikes in its blow `move`, where it is now: of a swarm, each of those that bite. */
  limbs(id: Entity, move: string, def: MoveDef): readonly Limb[];
  /** Where what `move` looses leaves body `id`. */
  source(id: Entity, move: string): V3 | undefined;
  /** The anchor, or the joint of the bone, called `name`. */
  point(id: Entity, name: string): V3 | undefined;
  /** Somewhere on it: the joint of one of its bones, `k` (0..1) choosing it. */
  some(id: Entity, k: number): V3 | undefined;
  /** The bone of it nearest to `to`, of those between `low` and `high` metres of height in the world. */
  nearest(id: Entity, to: V3, low: number, high: number): string | undefined;
  /** A place on its own skin near `to` that is turned to the light at `light`; another beside such a place, about `far` metres off; and where one is now, whatever the body has done since (modelPlaces.ts). */
  skin(id: Entity, to: V3, light: V3): Spot | undefined;
  beside(id: Entity, spot: Spot, far: number): Spot | undefined;
  on(id: Entity, spot: Spot): V3 | undefined;
  /** How tall it stands, metres. */
  height(id: Entity): number | undefined;
}

export function createBodyPoints(posed: (id: Entity) => Posed | undefined): BodyPoints {
  const on = (mats: Float32Array, bone: number, to: readonly [number, number, number]): V3 => {
    const out = { x: 0, y: 0, z: 0 };
    pointOn(mats, 0, bone, to, out);
    return out;
  };
  const at = (p: Posed, bone: number, to: readonly [number, number, number]): V3 => on(p.mats, bone, to);
  return {
    limbs(id, move, def) {
      const p = posed(id);
      if (!p) return [];
      const its = strikersOf(p.model, move, def, p.scale);
      return [p.mats, ...(p.pack ?? [])].flatMap((mats, i) => its.map((s) => ({ name: i ? `${s.name}:${i}` : s.name, tip: on(mats, s.tip.bone, s.tip.at), base: on(mats, s.base.bone, s.base.at) })));
    },
    source(id, move) {
      const p = posed(id);
      const a = p && sourceOf(p.model, move);
      return p && a ? at(p, a.bone, a.at) : undefined;
    },
    point(id, name) {
      const p = posed(id);
      if (!p) return undefined;
      const a = p.model.anchors.find((n) => n.name === name);
      if (a) return at(p, a.bone, a.at);
      const b = p.model.bones.findIndex((n) => n.name === name);
      return b < 0 ? undefined : at(p, b, p.model.bones[b].at);
    },
    some(id, k) {
      const p = posed(id);
      if (!p) return undefined;
      const b = 1 + Math.floor(k * (p.model.bones.length - 1)); // (never its root, which is the ground under it)
      return p.model.bones[b] && at(p, b, p.model.bones[b].at);
    },
    nearest(id, to, low, high) {
      const p = posed(id);
      if (!p) return undefined;
      let [name, least] = [undefined as string | undefined, Infinity];
      p.model.bones.forEach((b, i) => {
        if (i === 0) return;
        const q = at(p, i, b.at);
        const d = Math.hypot(q.x - to.x, q.y - to.y, q.z - to.z);
        if (q.y >= low && q.y <= high && d < least) [name, least] = [b.name, d];
      });
      return name;
    },
    skin(id, to, light) {
      const p = posed(id);
      return p && litPlace(p, to, light);
    },
    beside(id, spot, far) {
      const p = posed(id);
      return p?.model === spot.model ? placeBeside(p, spot, far) : undefined;
    },
    on(id, spot) {
      const p = posed(id);
      return p && placeNow(p, spot);
    },
    height(id) {
      const p = posed(id);
      return p && p.model.height * p.scale;
    },
  };
}
