/**
 * Where on a creature's body its blows are struck and its casts leave, in the world, as it is drawn this frame (docs/FX_FIDELITY.md): the
 * limbs that strike in the blow it is in (models/modelStrikers.ts), the point what it looses leaves by, and any anchor or bone by its name
 * (a cue of its change of phase: render/bossPhaseFx.ts). Nothing for a creature drawn as its picture, or not drawn. Pure: no Three.js.
 */

import type { V3 } from '../../core/geom';
import type { Entity } from '../../core/ecs';
import type { MoveDef } from '../../data/moves';
import type { CreatureModel } from './modelFormat';
import { pointOn } from './modelPose';
import { sourceOf, strikersOf } from './modelStrikers';

/** A body as last drawn: its model, its bones' matrices (from 0) and its size against the model's. */
export interface Posed { model: CreatureModel; mats: Float32Array; scale: number }

export interface Limb { name: string; tip: V3; base: V3 }

export interface BodyPoints {
  /** What of body `id` strikes in its blow `move`, where it is now. */
  limbs(id: Entity, move: string, def: MoveDef): readonly Limb[];
  /** Where what `move` looses leaves body `id`. */
  source(id: Entity, move: string): V3 | undefined;
  /** The anchor, or the joint of the bone, called `name`. */
  point(id: Entity, name: string): V3 | undefined;
  /** How tall it stands, metres. */
  height(id: Entity): number | undefined;
}

export function createBodyPoints(posed: (id: Entity) => Posed | undefined): BodyPoints {
  const at = (p: Posed, bone: number, on: readonly [number, number, number]): V3 => {
    const out = { x: 0, y: 0, z: 0 };
    pointOn(p.mats, 0, bone, on, out);
    return out;
  };
  return {
    limbs(id, move, def) {
      const p = posed(id);
      return p ? strikersOf(p.model, move, def, p.scale).map((s) => ({ name: s.name, tip: at(p, s.tip.bone, s.tip.at), base: at(p, s.base.bone, s.base.at) })) : [];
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
    height(id) {
      const p = posed(id);
      return p && p.model.height * p.scale;
    },
  };
}
