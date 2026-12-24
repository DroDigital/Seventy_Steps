/**
 * VariantSwap hook (spec §3A): at Fractured sanity or lower, creatures show their eldritch variant
 * (look, name, moves, stats) and change back once the mind climbs out. A boss phase may also reveal
 * that form, keeping it visible while that phase lasts (for one marked `variantByPhase`, the only way). It listens for band changes; bossFight.ts
 * also syncs phase changes and resets. The rebuild itself is `morph` in creatures.ts.
 * Creatures spawned with a requested variant keep it.
 */

import type { Entity } from '../core/ecs';
import { getEntity } from '../data/registry';
import type { Fight, Game } from './components';
import { morph } from './creatures';
import { atOrBelow } from './sanity';

/** A change of body for good ends the doubles of the body it was (realityTricks.ts `decoys`): each is gone on the next step. */
function dismissDoubles(g: Game, f: Fight): void {
  for (const id of f.minions) {
    const double = g.ecs.c.phantom.get(id);
    if (double?.decoy) double.life = 1;
  }
}

/** Brings one swapping creature in line with the mind. */
export function syncVariant(g: Game, id: Entity): void {
  const s = g.ecs.c.swap.get(id);
  if (!s) return;
  const byPhase = !!getEntity(s.id)?.variantByPhase; // (one whose variant is its fight's later body shows it by its phase alone)
  if (byPhase && (g.ecs.c.health.get(id)?.hp ?? 1) <= 0) return; // (2026-12-22) and dies, and lies, in the body its fight ended in, however the mind turns meanwhile
  const fight = g.ecs.c.fight.get(id);
  const revealed = fight?.engaged && fight.script.phases[fight.phase]?.eldritch;
  const eldritch = !!revealed || (!byPhase && atOrBelow(g.mind, 'fractured'));
  if (eldritch === s.eldritch) return;
  s.eldritch = eldritch;
  if (byPhase && fight) dismissDoubles(g, fight); // (2026-12-24: one of the Pharaoh's stood by, crowned and smiling, long after he had taken off his face)
  morph(g, id, s.id, eldritch ? 'eldritch' : undefined);
}

export function registerVariantSwap(g: Game): void {
  g.events.on('SanityBandChanged', () => {
    for (const id of g.ecs.c.swap.keys()) syncVariant(g, id);
  });
}
