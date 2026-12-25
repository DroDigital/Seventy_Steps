/**
 * A horror's sweep can be rolled into (2026-12-25, docs/REBALANCE.md, rule 6): whoever stands before it and rolls toward the side the swing comes
 * from is under it for no longer than the roll protects. Cthulhu's second claw and Mother Hydra's paws lay for up to 34 frames on them, so a dodge
 * timed well was struck all the same. A blow that carries its horror along is left by a step aside, and one that shoves is held by the guard: neither is asked here.
 */
import { describe, expect, it } from 'vitest';
import { BOSS_BAND } from '../src/data/bossPunish';
import type { HitDef } from '../src/data/moves';
import { PLAYER_MOVES } from '../src/data/moves';
import { bossGame } from './bossHelpers';

const BODY = 0.35; // the investigator's own half width
const GAP = 1.2; // metres before the horror's body, where one stands to strike it
const roll = PLAYER_MOVES.roll;
const SAFE = roll.iframes![1] - roll.iframes![0];
const TRAVEL = roll.motion!;

/** The frames `hit` lies on one who stands before a body `radius` broad, rolling into the swing from its first frame. */
function under(hit: HitDef, radius: number): number {
  const off = radius + GAP;
  const frames = hit.window[1] - hit.window[0];
  let n = 0;
  for (let i = 0; i <= frames; i++) {
    const swung = hit.arc[0] + ((hit.arc[1] - hit.arc[0]) * i) / Math.max(1, frames);
    const rolled = TRAVEL.distance * Math.min(1, i / (TRAVEL.window[1] - TRAVEL.window[0]));
    const turned = (swung * Math.PI) / 180 - (rolled / off) * Math.sign(hit.arc[0] - hit.arc[1]);
    const [along, across] = [Math.cos(turned) * off, Math.abs(Math.sin(turned) * off)];
    const gap = along <= 0 ? Infinity : along <= hit.reach ? across : Math.hypot(along - hit.reach, across);
    if (gap <= hit.radius + BODY) n++;
  }
  return n;
}

describe('a sweep can be rolled into', () => {
  it.each(Object.keys(BOSS_BAND))('%s', (id) => {
    const { g, boss } = bossGame(id);
    const radius = g.ecs.c.body.get(boss)!.radius;
    for (const [name, m] of Object.entries(g.ecs.c.actor.get(boss)!.moves)) {
      if (!m.hit || m.hit.arc[0] === m.hit.arc[1] || m.motion || m.hit.push) continue;
      expect(under(m.hit, radius), `${name}: frames under it, of the ${SAFE} a roll is safe for`).toBeLessThanOrEqual(SAFE);
    }
  });
});
