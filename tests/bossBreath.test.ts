/** The pause in a horror's pattern (2026-12-04, tactics.ts `breathe`, `PUNISH.breath`): after every few blows it holds back, the time a person heals in. */
import { describe, expect, it } from 'vitest';
import { ATTACKS } from '../src/data/attacks';
import { PUNISH, RECALIBRATED, type PunishBand } from '../src/data/bossPunish';
import { PLAYER_MOVES } from '../src/data/moves';
import { fight } from '../src/systems/tactics';
import { bossGame, engage, type BossGame } from './bossHelpers';
import { place, steps } from './helpers';

const BANDS: readonly PunishBand[] = ['first', 'middle', 'deep', 'last'];

/** The horror's cooldown as it chooses each of its first `n` blows, the investigator standing before it and not to be killed. */
function chosen(b: BossGame, n: number): number[] {
  engage(b);
  b.g.ecs.c.health.get(b.g.player.id)!.immortal = true;
  const out: number[] = [];
  for (let i = 0, last = 0; i < 60 * 60 && out.length < n; i++) {
    steps(b.g, 1);
    if ((b.fight.struck ?? 0) > last) [last, out[out.length]] = [b.fight.struck!, b.g.ecs.c.brain.get(b.boss)!.cooldown];
  }
  return out;
}

describe('the breath in a horror\'s pattern (2026-12-04)', () => {
  it('outlasts each band\'s longest gap by a dose of Reagent and a roll, and comes no seldomer than every fifth blow', () => {
    for (const band of BANDS) {
      const { breath, gap } = PUNISH[band];
      expect(breath[0], band).toBeGreaterThanOrEqual(2);
      expect(breath[0], band).toBeLessThanOrEqual(5);
      expect(breath[1], band).toBeGreaterThanOrEqual(gap[1] + PLAYER_MOVES.inject.frames + PLAYER_MOVES.roll.iframes[1]);
    }
  });

  it('is longer and oftener the earlier a horror is met', () => {
    BANDS.slice(1).forEach((band, i) => {
      expect(PUNISH[band].breath[1], band).toBeLessThanOrEqual(PUNISH[BANDS[i]].breath[1]);
      expect(PUNISH[band].breath[0], band).toBeGreaterThanOrEqual(PUNISH[BANDS[i]].breath[0]);
    });
  });

  it('holds Ephraim Waite back after every third blow he chooses, and only then', () => {
    const [after, frames] = PUNISH.first.breath;
    const seen = chosen(bossGame('ephraim_waite', undefined, 2), after * 2);
    expect(seen).toHaveLength(after * 2);
    seen.forEach((cd, i) => ((i + 1) % after === 0 ? expect(cd, `blow ${i + 1}`).toBe(frames) : expect(cd, `blow ${i + 1}`).toBeLessThan(frames)));
  });

  it('gives no pause to heal in once a horror is recalibrated under the soulslike\'s contract (2026-12-05): one drinks in its openings', () => {
    expect(RECALIBRATED.has('dr_munoz')).toBe(true);
    const [after, frames] = PUNISH.first.breath;
    const seen = chosen(bossGame('dr_munoz', undefined, 2), after * 2);
    expect(seen).toHaveLength(after * 2);
    seen.forEach((cd, i) => expect(cd, `blow ${i + 1}`).toBeLessThan(frames));
  });

  it('holds its ground in its breath, where between blows it keeps its distance: the pause is an opening to punish in, not only to heal', () => {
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
    expect(step(PUNISH.last.breath[1])).toBe(0); // in its breath it stands
  });

  it('leaves the sea pair to the pair\'s own breather', () => {
    const b = bossGame('father_dagon', undefined, 3);
    engage(b);
    b.g.ecs.c.health.get(b.g.player.id)!.immortal = true;
    const struck = new Set<string>();
    for (let i = 0; i < 60 * 20; i++) {
      steps(b.g, 1);
      const move = b.g.ecs.c.actor.get(b.boss)!.move;
      if (move && move in ATTACKS) struck.add(move);
    }
    expect(struck.size).toBeGreaterThan(0);
    expect(b.fight.struck).toBeUndefined();
  });
});
