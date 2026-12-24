/**
 * Another of a creature's bodies, seen in its place for a moment (2026-12-23, Phase 19a): a scene's beat (data/cutscenes.ts `glimpse`) bids it
 * behind a flash. Zkauba's: the man stands with his back to you, the light goes, and for a few frames something with a snout is there. It
 * stands as it is carried, under an id of its own, so its first body, its act going on unseen, is as it would have been when it comes
 * back. Only where both are drawn as their models: a painted picture shows no other. The state only: render/models/modelViews.ts draws it.
 */

import type { Entity } from '../../core/ecs';
import { getEntity, variantOf } from '../../data/registry';
import type { ModelDraw } from './modelViews';

type Glimpse = { as: NonNullable<ModelDraw['variant']>; until: number; back: number };

export interface ModelGlimpses {
  /** `entity` is seen as its `as` for `seconds` from `time`, `back` metres behind where it stands. */
  bid(entity: Entity, as: Glimpse['as'], seconds: number, back: number, time: number): void;
  /** Creature `d` as the other it is seen as at `time`; undefined where it is itself. */
  of(d: ModelDraw, time: number): ModelDraw | undefined;
  forget(live: ReadonlySet<Entity>): void;
}

export function createModelGlimpses(): ModelGlimpses {
  const now = new Map<Entity, Glimpse>();
  return {
    bid: (entity, as, seconds, back, time) => void now.set(entity, { as, until: time + seconds, back }),
    of(d, time) {
      const seen = now.get(d.id);
      if (!seen) return undefined;
      const base = time < seen.until ? getEntity(d.cid) : undefined;
      const def = base && variantOf(base, seen.as);
      if (!def) return void now.delete(d.id);
      return { ...d, id: -1 - d.id, variant: seen.as, def, x: d.x - Math.sin(d.yaw) * seen.back, z: d.z - Math.cos(d.yaw) * seen.back };
    },
    forget(live) {
      for (const id of now.keys()) if (!live.has(id)) now.delete(id);
    },
  };
}
