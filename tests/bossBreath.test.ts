/** No horror holds back to let one heal (2026-12-05 for those recalibrated, 2026-12-25 for every one): one drinks in the openings its blows leave, and a longer wait of its own is one of them. */
import { describe, expect, it } from 'vitest';
import { PUNISH, bandOf, type PunishBand } from '../src/data/bossPunish';
import { PLAYER_MOVES } from '../src/data/moves';
import { fight } from '../src/systems/tactics';
import { bossGame, engage, type BossGame } from './bossHelpers';
import { place, steps } from './helpers';

const BANDS: readonly PunishBand[] = ['first', 'middle', 'deep', 'last'];

/** The longest a horror waits after each of its first `n` blows, the investigator standing before it and not to be killed. */
function waits({ g, boss }: BossGame, n: number): number[] {
  g.ecs.c.health.get(g.player.id)!.immortal = true;
  const out: number[] = [];
  const [a, br] = [g.ecs.c.actor.get(boss)!, g.ecs.c.brain.get(boss)!];
  for (let i = 0, was: string | null = null; i < 60 * 60 && out.length < n; i++) {
    steps(g, 1);
    if (was && !a.move && a.last === was) out.push(br.cooldown);
    was = a.move;
  }
  return out;
}

describe('the openings one heals in', () => {
  it('hold a dose of Reagent between a blow and the next, in every band', () => {
    for (const band of BANDS) expect(PUNISH[band].least + PUNISH[band].gap[0], band).toBeGreaterThan(PLAYER_MOVES.inject.item!);
  });

  it.each(['ephraim_waite', 'dr_munoz', 'yig', 'nyarlathotep'])('%s never holds back past its own wait', (id) => {
    const b = bossGame(id, undefined, 2);
    engage(b);
    const own = b.g.ecs.c.brain.get(b.boss)!.def.params.cooldown;
    const most = Math.max(PUNISH[bandOf(id)!].gap[1], own[1]);
    const seen = waits(b, 8);
    expect(seen.length).toBeGreaterThan(4);
    for (const wait of seen) expect(wait).toBeLessThanOrEqual(most);
  });

  it('are punished too: held back longer than its wait, a horror that keeps its distance holds its ground', () => {
    const b = bossGame('umr_at_tawil');
    engage(b);
    const c = b.g.ecs.c;
    const at = c.transform.get(b.boss)!.pos;
    place(b.g, b.g.player.id, at.x, at.z + 2, Math.PI); // inside the 4 m it keeps
    const [br, m] = [c.brain.get(b.boss)!, c.mover.get(b.boss)!];
    const step = (cooldown: number): number => {
      Object.assign(br, { cooldown });
      [m.vx, m.vz] = [0, 0];
      fight(b.g, b.boss, br, m, b.g.player.id, b.fight.arena);
      return Math.hypot(m.vx, m.vz);
    };
    expect(step(PUNISH.last.gap[1])).toBeGreaterThan(0); // between blows it steps back
    expect(step(PUNISH.last.gap[1] * 2)).toBe(0);
  });
});
