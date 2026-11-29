/** The mercy after a blow lands (2026-11-29, systems/mercy.ts): one mistake buys a breath, not the next blow. */
import { describe, expect, it } from 'vitest';
import { PUNISH } from '../src/data/bossPunish';
import { PLAYER_MOVES } from '../src/data/moves';
import { setArena } from '../src/systems/bossFight';
import { strike, type Blow } from '../src/systems/combat';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { mercyFor } from '../src/systems/mercy';
import { bossGame, engage } from './bossHelpers';
import { place } from './helpers';

const blow = (damage: number, extra: Partial<Blow> = {}): Blow => ({ damage, poise: 0, guard: 0, hitstop: 0, parryable: false, interrupts: false, ...extra });

describe('the mercy after a blow lands (2026-11-29)', () => {
  it('a horror whose blow lands waits its band\'s longest gap and its mercy before the next', () => {
    const b = bossGame('dr_munoz');
    engage(b);
    const br = b.g.ecs.c.brain.get(b.boss)!;
    br.cooldown = 0;
    expect(b.fight.engaged).toBe(true);
    expect(strike(b.g, b.boss, b.g.player.id, blow(10))).toBe('hit');
    expect(br.cooldown).toBe(mercyFor('dr_munoz'));
    expect(mercyFor('dr_munoz')).toBe(PUNISH.first.gap[1] + PUNISH.first.mercy);
    for (const band of Object.values(PUNISH)) expect(band.gap[1] + band.mercy).toBeGreaterThanOrEqual(PLAYER_MOVES.inject.frames + 30); // a whole dose of Reagent, and a step clear
  });

  it('the bands give the early horrors the longest breath', () => {
    const order = (['first', 'middle', 'deep', 'last'] as const).map((b) => PUNISH[b].gap[1] + PUNISH[b].mercy);
    expect([...order].sort((a, b) => b - a)).toEqual(order);
  });

  it('a lingering tick, a blow on someone else and a lesser foe\'s blow earn nothing', () => {
    const b = bossGame('dr_munoz');
    engage(b);
    const br = b.g.ecs.c.brain.get(b.boss)!;
    br.cooldown = 0;
    strike(b.g, b.boss, b.g.player.id, blow(10, { lingering: true }));
    expect(br.cooldown).toBe(0);
    const foe = spawnCreature(b.g, 'deep_one', { x: 30, z: 30, yaw: 0 })!;
    const fb = b.g.ecs.c.brain.get(foe)!;
    fb.cooldown = 0;
    strike(b.g, foe, b.g.player.id, blow(10));
    expect(fb.cooldown).toBe(0);
    expect(br.cooldown).toBe(0); // the horror owes nothing for another's blow
  });

  it('a horror fighting beside the one that struck waits with it (the sea pair)', () => {
    const g = createGame({ creature: 'father_dagon' });
    const dagon = [...g.ecs.c.fight.keys()][0];
    place(g, dagon, -4, 0, 0);
    const hydra = spawnCreature(g, 'mother_hydra', { x: 4, z: 0, yaw: 0 })!;
    setArena(g, hydra, { ...g.ecs.c.fight.get(dagon)!.arena });
    place(g, g.player.id, 0, 10, Math.PI);
    for (const id of [dagon, hydra]) {
      Object.assign(g.ecs.c.brain.get(id)!, { state: 'engage', target: g.player.id, cooldown: 0 });
      g.ecs.c.fight.get(id)!.engaged = true;
    }
    expect(strike(g, dagon, g.player.id, blow(10))).toBe('hit');
    expect(g.ecs.c.brain.get(dagon)!.cooldown).toBe(mercyFor('father_dagon'));
    expect(g.ecs.c.brain.get(hydra)!.cooldown).toBe(mercyFor('mother_hydra'));
  });
});
