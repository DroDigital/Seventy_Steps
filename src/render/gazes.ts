/**
 * Where a sweeping beam that is a look leaves its caster (2026-12-22, Phase 16d; data/beamStyles.ts `BEAM_GAZES`): from between its eyes, as its
 * model has them now, or by its height where it is drawn as its picture. The beam and what gathers for it (beams.ts, castFx.ts, foeCast.ts) all ask here.
 */

import type { V3 } from '../core/geom';
import { BEAM_GAZES } from '../data/beamStyles';
import type { Game } from '../systems/components';
import { creatureOf } from '../systems/creatures';

export type PointOf = (id: number) => Readonly<V3> | undefined;

/** Where on its line each ray of `id`'s look comes down, metres out, the nearest first: none for a creature whose beams are no look. */
export const landsOf = (g: Game, id: number): readonly number[] | undefined => BEAM_GAZES[creatureOf(g, id)?.id ?? ''];

export function gazeAt(g: Game, id: number, eyes: PointOf): Readonly<V3> | undefined {
  const p = g.ecs.c.transform.get(id)?.pos;
  if (!p || !landsOf(g, id)) return undefined;
  return eyes(id) ?? { x: p.x, y: p.y + (g.ecs.c.body.get(id)?.height ?? 1.8) * 0.93, z: p.z };
}
