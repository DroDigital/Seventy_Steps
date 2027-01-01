/**
 * The hunts the side quests ask for (2026-12-27, asked for: "elimination tasks"; data/quests.ts `hunt`): each creature of the kinds asked
 * that falls to the investigator while the stage is open counts, wherever it is met, once for every hunt that wants it. What falls to their
 * companion, to a fire of theirs or to a dungeon's trap falls to them too (combat.ts credits them with it); what another creature fells does
 * not. The count is kept in the overworld by quest, and so in the save, until the stage closes. The map leads to the nearest of them left
 * standing at its post, so a hunt is a walk to a known place and never a search. Pure: no Three.js.
 */

import type { XZ } from '../core/geom';
import { QUESTS, type Goal } from '../data/quests';
import { REGIONS } from '../data/regions';
import type { SpawnPoint } from '../world/placements';
import { regionPlan, type RegionPlan } from '../world/regionPlan';
import { realmAt } from '../world/worldMap';
import type { Game } from './components';

export type Hunt = Extract<Goal, { kind: 'hunt' }>;

/** How many have fallen of those the open hunt of `quest` asks. */
export const huntCount = (g: Pick<Game, 'overworld'>, quest: string): number => g.overworld?.hunted.get(quest) ?? 0;

/** Counts the kills the open hunts wait on. Call once per game. */
export function registerHunts(g: Game): void {
  g.events.on('Died', ({ entity, killer }) => {
    const ow = g.overworld;
    const kind = g.ecs.c.dread.get(entity)?.id;
    if (!ow || !kind || killer !== g.player.id) return;
    for (const [quest, stage] of ow.quests) {
      const goal = QUESTS[quest]?.stages[stage]?.goal;
      if (goal?.kind !== 'hunt' || !goal.kinds.includes(kind)) continue;
      const n = huntCount(g, quest) + 1;
      if (n > goal.n) continue;
      ow.hunted.set(quest, n);
      g.events.emit('Hunted', { quest, n, of: goal.n });
    }
  });
}

const posts = new WeakMap<RegionPlan, Map<string, readonly SpawnPoint[]>>();

/** The posts of a realm's open land that creatures of these kinds stand at (its dungeons' are left out: a lead does not send one down a stair for a rat). */
function postsOf(region: string, kinds: readonly string[]): readonly SpawnPoint[] {
  const def = REGIONS.find((r) => r.id === region);
  if (!def) return [];
  const plan = regionPlan(def);
  const known = posts.get(plan) ?? posts.set(plan, new Map()).get(plan)!;
  const key = kinds.join();
  return known.get(key) ?? known.set(key, [...plan.spawns.values()].flat().filter((s) => kinds.includes(s.entity) && !s.unique)).get(key)!;
}

/** Where a hunt goes next: the nearest of its kinds still at its post, in the realm the investigator is in or else in the hunt's own. Null when every one of them is down until the next rest. */
export function huntPlace(g: Game, hunt: Hunt): XZ | null {
  const at = g.ecs.c.transform.get(g.player.id)!.pos;
  const killed = g.overworld?.killed;
  for (const region of new Set([realmAt(at.x, at.z)?.id ?? hunt.region, hunt.region])) {
    let best: { p: XZ; d: number } | null = null;
    for (const s of postsOf(region, hunt.kinds)) {
      if (killed?.has(s.id)) continue;
      const d = Math.hypot(s.at.x - at.x, s.at.z - at.z);
      if (!best || d < best.d) best = { p: { x: s.at.x, z: s.at.z }, d };
    }
    if (best) return best.p;
  }
  return null;
}
