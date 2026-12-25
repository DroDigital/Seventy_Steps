import { describe, expect, it } from 'vitest';
import { emptyInput, type InputFrame } from '../src/core/input';
import { PLAYER_MOVES } from '../src/data/moves';
import { PLAYER, SIM, STAMINA } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { foeDamage } from '../src/systems/cycles';
import type { Game, GameEvents } from '../src/systems/components';
import { createGame, stepGame } from '../src/systems/game';
import { place, press, steps } from './helpers';

const guard: InputFrame = { ...emptyInput(), held: press('block').held };

/** Actual roster stats and compiled moves; only the choice of attack is hand-driven. */
function otherGods() {
  const g = createGame({ creature: 'other_gods' });
  const player = g.player.id;
  const [boss] = [...g.ecs.c.fight].find(([, fight]) => fight.id === 'other_gods')!;
  g.ecs.c.brain.delete(boss);
  place(g, boss, 0, 5, 0);
  place(g, player, 0, 10, Math.PI);
  g.camera.yaw = Math.PI;
  const stamina = g.ecs.c.stamina.get(player)!;
  const hits: (GameEvents['Hit'] & { stamina: number })[] = [];
  g.events.on('Hit', (hit) => {
    if (hit.attacker === boss && hit.target === player) hits.push({ ...hit, stamina: stamina.value });
  });
  return { g, player, boss, stamina, hits };
}

/** The tremor's first foot alone (2026-12-23: a second comes down after it, `othergods_tremor_2`, with a ring of its own). */
function firstFoot({ g, boss }: { g: Game; boss: number }): void {
  const actor = g.ecs.c.actor.get(boss)!;
  actor.moves = { ...actor.moves, othergods_tremor: { ...actor.moves.othergods_tremor, then: undefined } };
  startMove(actor, 'othergods_tremor');
}

function until(g: Game, done: () => boolean, input: InputFrame = guard, max = 300): void {
  for (let n = 0; n < max && !done(); n++) stepGame(g, input);
  expect(done()).toBe(true);
}

describe('stamina against the Other Gods', () => {
  it('blocks a wave for at most 40 base stamina, leaving a full roll and counterattack', () => {
    const { g, player, boss, stamina, hits } = otherGods();
    expect(g.player.levels.endurance).toBe(0);
    expect(stamina.max).toBe(100);
    firstFoot({ g, boss });
    until(g, () => hits.length > 0);

    expect(hits[0]).toMatchObject({ outcome: 'blocked', damage: 0, stamina: 60.5 });
    expect(100 - hits[0].stamina).toBeLessThanOrEqual(40);
    expect(hits[0].stamina).toBeGreaterThanOrEqual(60);
    expect(g.ecs.c.health.get(player)!.hp).toBe(PLAYER.hp);

    steps(g, 4, guard); // the blocked impact's hitstop ends before the dodge input
    stepGame(g, { ...press('dodge'), moveX: 1 });
    const release = emptyInput();
    release.moveX = 1;
    release.released.dodge = true;
    stepGame(g, release);
    const actor = g.ecs.c.actor.get(player)!;
    expect(actor.move).toBe('roll');
    expect(stamina.value).toBeCloseTo(60.5 - PLAYER_MOVES.roll.stamina, 6);
    until(g, () => actor.frame >= PLAYER_MOVES.roll.cancel, emptyInput());
    stepGame(g, press('light'));
    expect(actor.move).toBe('light1');
    expect(stamina.value).toBeGreaterThan(0);

    until(g, () => g.ecs.c.wave.size === 0, emptyInput());
    expect(hits).toHaveLength(1); // the same expanding wave cannot bill the guard again
    expect(g.ecs.c.health.get(player)!.hp).toBe(PLAYER.hp);
  });

  it('breaks a low-stamina guard and only absorbs the funded share of the wave', () => {
    const { g, player, boss, stamina, hits } = otherGods();
    stamina.value = 20;
    stamina.delay = STAMINA.regenDelay * 4; // (none comes back while the foot is lifted)
    firstFoot({ g, boss });
    until(g, () => hits.length > 0);

    const wave = g.ecs.c.actor.get(boss)!.moves.othergods_tremor.wave!;
    const overflow = Math.round(wave.damage * foeDamage(g, boss)) * (1 - 20 / 39.5); // the same 39.5 cost as a fully blocked wave, of the blow as it falls (2026-11-29: its standing's weight at any level)
    expect(hits[0]).toMatchObject({ outcome: 'guardBreak', stamina: 0 });
    expect(hits[0].damage).toBeCloseTo(overflow, 6);
    expect(g.ecs.c.actor.get(player)!.move).toBe('guardBreak');
    expect(g.ecs.c.health.get(player)!.hp).toBeCloseTo(PLAYER.hp - overflow, 6);
  });

  it('lets a full bar guard both rings of the tremor, each billed once, and leaves less than a roll and a blow', () => {
    const { g, player, boss, stamina, hits } = otherGods();
    startMove(g.ecs.c.actor.get(boss)!, 'othergods_tremor');
    until(g, () => hits.length > 1);
    expect(hits.map((h) => h.outcome)).toEqual(['blocked', 'blocked']);
    until(g, () => g.ecs.c.wave.size === 0);
    expect(hits).toHaveLength(2); // two feet, two rings, two costs
    expect(hits[1].stamina).toBeGreaterThan(0);
    expect(hits[1].stamina).toBeLessThan(PLAYER_MOVES.roll.stamina + PLAYER_MOVES.light1.stamina! + 1); // (so rolling them, as the lesson says, is the better answer; 0.7 over since the second foot takes its weight's time to come down, 2026-12-24: for the rebalance)
    expect(g.ecs.c.health.get(player)!.hp).toBe(PLAYER.hp);
    expect(stamina.value).toBeGreaterThan(0);
  });

  it('keeps a heavy slam costly and breaks a guard that takes repeated slams', () => {
    const { g, player, boss, stamina, hits } = otherGods();
    const actor = g.ecs.c.actor.get(boss)!;
    for (let n = 0; n < 4; n++) {
      startMove(actor, 'othergods_smite_2'); // the heavy second smite (2026-11-24: their own)
      until(g, () => hits.length > n);
      if (hits[n].outcome === 'guardBreak') break;
      until(g, () => actor.move === null);
    }

    const firstCost = 100 - hits[0].stamina;
    expect(hits[0]).toMatchObject({ outcome: 'blocked', damage: 0 });
    expect(firstCost).toBeGreaterThan(50);
    expect(firstCost).toBeLessThanOrEqual(65);
    expect(hits.length).toBeGreaterThan(1);
    expect(hits.at(-1)).toMatchObject({ outcome: 'guardBreak', stamina: 0 });
    expect(hits.at(-1)!.damage).toBeGreaterThan(0);
    expect(stamina.value).toBe(0);
    expect(g.ecs.c.health.get(player)!.hp).toBeCloseTo(PLAYER.hp - hits.at(-1)!.damage, 6);
  });

  it('refuses another full-duration roll when the remaining stamina cannot cover its cost', () => {
    const { g, player, stamina } = otherGods();
    const actor = g.ecs.c.actor.get(player)!;
    const down = press('dodge');
    const release = emptyInput();
    release.moveX = 1;
    release.released.dodge = true;
    stepGame(g, down);
    stepGame(g, release);
    expect(actor.move).toBe('roll');

    let rolls = 1;
    for (; rolls < 10; rolls++) {
      steps(g, PLAYER_MOVES.roll.frames - 2);
      stepGame(g, down); // frame 47: hold the next tap, without cutting this roll short
      expect(actor.frame).toBe(PLAYER_MOVES.roll.frames - 1);
      stepGame(g, release); // frame 48: the whole roll ends before the next one is requested
      if (actor.move === null) break;
      expect(actor.move).toBe('roll');
      expect(actor.frame).toBe(0);
    }

    expect(rolls).toBe(6); // the sixth roll starts on the ten left and overdraws the bar; no seventh starts from the debt
    expect(actor.move).toBeNull();
    const remaining = PLAYER.stamina - rolls * PLAYER_MOVES.roll.stamina;
    expect(stamina.value).toBeGreaterThanOrEqual(remaining);
    expect(stamina.value).toBeLessThanOrEqual(remaining + STAMINA.regen / SIM.hz); // recovery can begin after the refused action
    expect(stamina.value).toBeLessThan(PLAYER_MOVES.roll.stamina);
  });
});
