/**
 * The open world's state and rules (spec §3D): the Elder Sign last rested at and those found, the
 * bosses and optional bosses slain for good, the foes killed since the last rest or death (they
 * return), the wounds of foes out of sight (only resting or dying makes them whole), and the tomes
 * read. Pure: no Three.js.
 */

import { newBreaks } from './breakables';
import { newTally } from './tally';
import { newWeather } from './weather';
import { HINTS_KEPT } from '../data/fieldGuide';
import { WORLD } from '../data/tuning';
import type { XZ } from '../core/geom';
import { isUnique } from '../world/placements';
import { planGap } from '../world/storeys';
import type { Game, Overworld } from './components';

export function createOverworld(sign: string): Overworld {
  return { sign, discovered: new Set([sign]), slain: new Set(), killed: new Set(), posts: new Map(), wounds: new Map(), read: new Set(), named: 0, called: new Set(), watched: new Set(), candles: new Set(), ending: null, alive: new Map(), region: null, chunk: -1, dirty: true, explored: new Map(), lookedFrom: -1, quests: new Map(), hunted: new Map(), tracked: null, markers: [], met: new Set(), sold: new Map(), tally: newTally(), said: new Set(), heardAt: -Infinity, places: new Set(), breaks: newBreaks(), told: new Set([HINTS_KEPT]), weather: newWeather() };
}

/**
 * Foes killed since the last rest come back (population.ts respawns them), and every foe is whole again and at its
 * post, except those whose post is within WORLD.signClear of `from`, where the rest or the rising is taken: a sign
 * inside a dungeon has its foes about it, and these stay down until a rest or a rising elsewhere, so a rest and a kill
 * cannot be repeated for Echoes (round 46).
 */
export function reopen(g: Game, from?: XZ): void {
  const ow = g.overworld;
  if (!ow) return;
  for (const id of [...ow.killed]) {
    const at = ow.posts.get(id);
    if (from && at && planGap(g.world, at, from) < WORLD.signClear) continue;
    ow.killed.delete(id);
    ow.posts.delete(id);
  }
  ow.wounds.clear();
  for (const [id, e] of ow.alive) { // the foes standing are let go and the nearest posts filled afresh: with the 60 alive, those that had stood in the killed ones' stead kept them from coming back
    if (isUnique(id) || id.startsWith('ally:')) continue;
    ow.alive.delete(id);
    g.ecs.despawn(e);
  }
  ow.dirty = true;
}

/** The wounds of every foe standing now or remembered, by spawn id (health fractions; the whole are left out). */
export function woundsNow(g: Game): Map<string, number> {
  const ow = g.overworld!;
  const out = new Map(ow.wounds);
  for (const [id, e] of ow.alive) {
    const h = g.ecs.c.health.get(e);
    if (h && h.hp > 0 && h.hp < h.max && !g.ecs.c.dead.has(e)) out.set(id, h.hp / h.max);
  }
  return out;
}

/** Subscribes the world's rules: kills are remembered (bosses for good), foes return on respawn, tomes stay read. */
export function registerOverworld(g: Game): void {
  const ow = g.overworld!;
  g.events.on('Died', ({ entity }) => {
    const origin = g.ecs.c.origin.get(entity);
    if (origin === undefined) return;
    if (!isUnique(origin)) {
      ow.killed.add(origin);
      const post = g.ecs.c.home.get(entity);
      if (post) ow.posts.set(origin, { x: post.x, y: post.y, z: post.z });
      return;
    }
    ow.slain.add(origin);
    g.events.emit('Vanquished', { entity, name: g.ecs.c.combatant.get(entity)?.name ?? origin });
  });
  g.events.on('Respawned', ({ entity }) => reopen(g, g.ecs.c.transform.get(entity)?.pos));
  g.events.on('InsightChanged', ({ cause, source }) => {
    if (cause === 'tome') ow.read.add(source);
  });
}
