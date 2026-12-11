import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { DEEP_ONE } from '../src/data/placeholders';
import { LEVELS, PLAYER, SIM, STAMINA } from '../src/data/tuning';
import { PLAYER_MOVES } from '../src/data/moves';
import { armedMoves, WEAPON_IDS } from '../src/data/weapons';
import { startMove } from '../src/systems/actions';
import type { Stamina } from '../src/systems/components';
import { applyLevels, staminaRegen } from '../src/systems/levels';
import { levelWorth } from '../src/systems/levelWorth';
import { controlMount } from '../src/systems/mounts';
import { createGame, stepGame } from '../src/systems/game';
import { absorb, canAfford, canStart, spend, tickStamina } from '../src/systems/stamina';
import { place, press, scriptedGame, steps } from './helpers';

const dt = 1 / SIM.hz;
const bar = (value = 100): Stamina => ({ value, max: 100, delay: 0 });

describe('stamina rules', () => {
  it('pays costs, never drops below zero, and delays regen after spending', () => {
    const s = bar(20);
    spend(s, 14);
    expect(s).toEqual({ value: 6, max: 100, delay: STAMINA.regenDelay });
    spend(s, 14);
    expect(s.value).toBe(0);
  });

  it('regenerates only after the delay, and never past the maximum', () => {
    const s = bar(50);
    spend(s, 10);
    for (let i = 0; i < STAMINA.regenDelay; i++) tickStamina(s, 'idle', dt);
    expect(s.value).toBe(40);
    tickStamina(s, 'idle', dt);
    expect(s.value).toBeCloseTo(40 + STAMINA.regen * dt);
    const full = bar(100);
    tickStamina(full, 'idle', dt);
    expect(full.value).toBe(100);
  });

  it('drains while sprinting and holds regen off', () => {
    const s = bar(10);
    for (let i = 0; i < SIM.hz; i++) tickStamina(s, 'sprint', dt);
    expect(s.value).toBe(0);
    expect(s.delay).toBe(STAMINA.sprintDelay);
  });

  it('waits only a short beat after a run ends, not an action\'s whole delay', () => {
    expect(STAMINA.sprintDelay).toBeLessThan(STAMINA.regenDelay);
    const s = bar(100);
    for (let i = 0; i < SIM.hz * 3; i++) tickStamina(s, 'sprint', dt);
    const left = s.value;
    expect(left).toBeCloseTo(100 - STAMINA.sprintDrain * 3, 3);
    for (let i = 0; i < STAMINA.sprintDelay; i++) tickStamina(s, 'idle', dt);
    expect(s.value).toBeCloseTo(left, 6); // nothing back during the beat
    tickStamina(s, 'idle', dt);
    expect(s.value).toBeCloseTo(left + STAMINA.regen * dt, 6); // and it comes back after it
  });

  it('a run that empties the bar can act again after the beat', () => {
    const s = bar(5);
    for (let i = 0; i < SIM.hz; i++) tickStamina(s, 'sprint', dt);
    expect(canAfford(s, STAMINA.sprintDrain * dt)).toBe(false);
    for (let i = 0; i <= STAMINA.sprintDelay; i++) tickStamina(s, 'idle', dt);
    expect(canAfford(s, STAMINA.sprintDrain * dt)).toBe(true);
  });

  it('a sprint does not cut short the delay of an action just taken', () => {
    const s = bar(100);
    spend(s, 14); // a blow, then straight into a run
    tickStamina(s, 'sprint', dt);
    expect(s.delay).toBe(STAMINA.regenDelay);
  });

  it('requires the full cost, while free actions and entities without stamina can act', () => {
    expect(canAfford(bar(13.9), 14)).toBe(false);
    expect(canAfford(bar(14), 14)).toBe(true);
    expect(canAfford(bar(0), 0)).toBe(true);
    expect(canAfford(bar(-1), 0)).toBe(false);
    expect(canAfford(undefined, 14)).toBe(true);
  });

  it('starts a costing action from any bar above empty, and a free one unless in debt', () => {
    expect(canStart(bar(0.01), 14)).toBe(true);
    expect(canStart(bar(0), 14)).toBe(false);
    expect(canStart(bar(-1), 14)).toBe(false);
    expect(canStart(bar(-1), 0)).toBe(false);
    expect(canStart(bar(0), 0)).toBe(true);
    expect(canStart(undefined, 14)).toBe(true);
  });

  it('breaks the guard exactly when a blocked hit empties the bar', () => {
    expect(absorb(bar(30), 22)).toBe(false);
    expect(absorb(bar(22), 22)).toBe(true);
    expect(absorb(bar(5), 22)).toBe(true);
  });

  it('preserves an attack debt through other drains and repays it after the delay', () => {
    const s = bar(1);
    spend(s, 14, true);
    expect(s.value).toBe(-13);
    spend(s, 2); // environmental drain cannot erase or deepen the debt
    expect(s.value).toBe(-13);
    expect(absorb(s, 10)).toBe(true);
    expect(s.value).toBe(-13);
    for (let i = 0; i < STAMINA.regenDelay; i++) tickStamina(s, 'idle', dt);
    expect(s.value).toBe(-13);
    tickStamina(s, 'idle', dt);
    expect(s.value).toBeCloseTo(-13 + STAMINA.regen * dt);
  });

  it('recovers from a successful block sooner than from an action', () => {
    const s = bar(100);
    absorb(s, 22);
    const left = s.value;
    for (let frame = 0; frame < STAMINA.guardDelay; frame++) tickStamina(s, 'idle', dt);
    expect(s.value).toBe(left);
    tickStamina(s, 'idle', dt);
    expect(s.value).toBeGreaterThan(left);
    expect(STAMINA.guardDelay).toBeLessThan(STAMINA.regenDelay);
  });
});

describe('stamina in play', () => {
  it('charges each action its cost, and an empty bar refuses the next one', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    stepGame(g, press('light'));
    expect(s.value).toBe(PLAYER.stamina - 14);
    steps(g, 40);
    const a = g.ecs.c.actor.get(g.player.id)!;
    expect(a.move).toBeNull();
    s.value = 0;
    s.delay = STAMINA.regenDelay; // emptied and still recovering
    stepGame(g, press('light'));
    expect(a.move).toBeNull();
    expect(s.value).toBe(0);
  });

  it.each([
    ['heavy', 'heavy1'], ['parry', 'parry'], ['throw', 'throw'],
  ] as const)('starts %s from any bar above empty and overdraws it, but not from zero', (button, move) => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    const a = g.ecs.c.actor.get(g.player.id)!;
    const cost = a.moves[move].stamina!;
    g.player.oil = 1;
    s.value = 0;
    s.delay = STAMINA.regenDelay;
    stepGame(g, press(button));
    expect(a.move).toBeNull();
    expect(s.value).toBe(0);
    s.value = 0.01;
    stepGame(g, press(button));
    expect(a.move).toBe(move);
    expect(s.value).toBeCloseTo(0.01 - cost);
  });

  it('allows a light attack with one stamina, pays the full cost and waits for the debt to recover', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    const a = g.ecs.c.actor.get(g.player.id)!;
    const cost = a.moves.light1.stamina!;
    s.value = 1;
    s.delay = STAMINA.regenDelay;
    stepGame(g, press('light'));
    expect(a.move).toBe('light1');
    expect(s.value).toBe(1 - cost);
    steps(g, a.moves.light1.frames + 1);
    expect(s.value).toBeLessThan(0);
    stepGame(g, press('light'));
    expect(a.move).toBeNull();
    stepGame(g, press('shoot'));
    expect(a.move).toBeNull(); // free shots also wait while the bar is negative
    const down = press('dodge');
    stepGame(g, down);
    const up = emptyInput();
    up.released.dodge = true;
    stepGame(g, up);
    expect(a.move).toBeNull();
    while (s.value <= 0) stepGame(g, emptyInput());
    stepGame(g, press('light'));
    expect(a.move).toMatch(/^light/);
    expect(s.value).toBeLessThan(0);
  });

  it('refuses a light attack at exactly zero', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    s.value = 0;
    s.delay = STAMINA.regenDelay;
    stepGame(g, press('light'));
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull();
  });

  it.each(WEAPON_IDS)('allows a chained light attack with one stamina using the %s', (weapon) => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    const a = g.ecs.c.actor.get(g.player.id)!;
    a.moves = armedMoves(weapon);
    a.last = 'light1';
    a.idle = 0;
    const next = a.moves.light1.combo!.light!;
    const cost = a.moves[next].stamina!;
    s.value = 1;
    s.delay = STAMINA.regenDelay;
    stepGame(g, press('light'));
    expect(a.move).toBe(next);
    expect(s.value).toBe(1 - cost);
  });

  it('a guard raised in debt absorbs no damage and cannot erase that debt', () => {
    const { g, player, deepOne } = scriptedGame();
    const s = g.ecs.c.stamina.get(player)!;
    const hp = g.ecs.c.health.get(player)!;
    place(g, player, 0, 1.2, Math.PI);
    place(g, deepOne, 0, 0, 0);
    s.value = -5;
    s.delay = STAMINA.regenDelay;
    const block = press('block');
    stepGame(g, block);
    startMove(g.ecs.c.actor.get(deepOne)!, 'claw');
    steps(g, DEEP_ONE.moves.claw.hit!.window[1] + 1, { ...emptyInput(), held: { ...block.held } });
    expect(hp.hp).toBeCloseTo(PLAYER.hp - DEEP_ONE.moves.claw.hit!.damage);
    expect(s.value).toBe(-5);
    expect(g.ecs.c.actor.get(player)!.move).toBe('guardBreak');
  });

  it.each([[0, 'backstep'], [1, 'roll']] as const)('a dodge starts from any bar above empty when movement is %s', (movement, move) => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    const a = g.ecs.c.actor.get(g.player.id)!;
    const cost = a.moves[move].stamina!;
    s.value = 0;
    s.delay = STAMINA.regenDelay;
    const down = press('dodge');
    down.moveY = movement;
    stepGame(g, down);
    const up = emptyInput();
    up.moveY = movement;
    up.released.dodge = true;
    stepGame(g, up);
    expect(a.move).toBeNull();
    expect(s.value).toBe(0);
    s.value = 0.01;
    stepGame(g, down);
    stepGame(g, up);
    expect(a.move).toBe(move);
    expect(s.value).toBeCloseTo(0.01 - cost);
  });

  it('a debt does not stack: the next costing action waits until the bar is above empty again', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    const a = g.ecs.c.actor.get(g.player.id)!;
    s.value = 1;
    s.delay = STAMINA.regenDelay;
    stepGame(g, press('heavy'));
    expect(a.move).toBe('heavy1');
    const owed = s.value;
    expect(owed).toBeLessThan(0);
    steps(g, a.moves.heavy1.frames + 1);
    stepGame(g, press('parry'));
    expect(a.move).toBeNull();
    expect(s.value).toBeLessThan(0);
  });

  it('fires a loaded revolver at zero stamina without spending or delaying recovery', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    s.value = 0;
    s.delay = STAMINA.regenDelay;
    stepGame(g, press('shoot'));
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('shoot');
    expect(s.value).toBe(0);
    expect(s.delay).toBe(STAMINA.regenDelay - 1);
    const ammo = g.player.ammo;
    steps(g, PLAYER_MOVES.shoot.shot.frame);
    expect(g.player.ammo).toBe(ammo - 1);
    expect(s.value).toBe(0);
  });

  it('does not sprint without enough stamina for the next simulation step, nor again until the bar recovers', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    s.value = STAMINA.sprintDrain * dt / 2;
    s.delay = STAMINA.regenDelay;
    g.player.dodgeHeld = PLAYER.dodgeTapFrames + 1;
    const input = emptyInput();
    input.held.dodge = true;
    input.moveY = 1;
    stepGame(g, input);
    expect(g.player.sprinting).toBe(false);
    expect(s.value).toBeCloseTo(STAMINA.sprintDrain * dt / 2);
    s.value = STAMINA.sprintDrain * dt;
    stepGame(g, input);
    expect(g.player.sprinting).toBe(false); // winded: a sliver does not start the run again
    s.value = STAMINA.sprintResume;
    stepGame(g, input);
    expect(g.player.sprinting).toBe(true);
    expect(s.value).toBeCloseTo(STAMINA.sprintResume - STAMINA.sprintDrain * dt);
  });

  it('applies the same sprint threshold to mounted galloping', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    const input = emptyInput();
    input.held.dodge = true;
    input.moveY = 1;
    g.player.dodgeHeld = PLAYER.dodgeTapFrames + 1;
    s.value = STAMINA.sprintDrain * dt / 2;
    controlMount(g, input);
    expect(g.player.sprinting).toBe(false);
    s.value = STAMINA.sprintDrain * dt;
    controlMount(g, input);
    expect(g.player.sprinting).toBe(false);
    s.value = STAMINA.sprintResume;
    controlMount(g, input);
    expect(g.player.sprinting).toBe(true);
  });

  it('does not turn an empty-cylinder trigger pull into a reload from an empty bar', () => {
    const { g } = scriptedGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    g.player.ammo = 0;
    g.player.rounds = 1;
    s.value = 0;
    s.delay = STAMINA.regenDelay;
    stepGame(g, press('shoot'));
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBeNull();
    expect(s.value).toBe(0);
    s.value = 0.01;
    stepGame(g, press('shoot'));
    expect(g.ecs.c.actor.get(g.player.id)!.move).toBe('reload');
    expect(s.value).toBeCloseTo(0.01 - PLAYER_MOVES.reload.stamina);
  });

  it('blocks frontal hits with stamina, and guard-breaks when a hit empties it', () => {
    const { g, player, deepOne } = scriptedGame();
    const s = g.ecs.c.stamina.get(player)!;
    const a = g.ecs.c.actor.get(player)!;
    const hp = g.ecs.c.health.get(player)!;
    const claw = DEEP_ONE.moves.claw;
    const block = press('block');
    for (const [start, outcome] of [
      [100, 'blocked'],
      [10, 'guardBreak'],
    ] as const) {
      place(g, player, 0, 1.2, Math.PI);
      place(g, deepOne, 0, 0, 0);
      s.value = start;
      s.delay = STAMINA.regenDelay; // measure the block from this bar, without recovering during the wind-up
      stepGame(g, block);
      startMove(g.ecs.c.actor.get(deepOne)!, 'claw');
      const seen: string[] = [];
      const off = g.events.on('Hit', (e) => seen.push(e.outcome));
      steps(g, claw.hit!.window[1] + 1, { ...emptyInput(), held: { ...block.held } });
      off();
      expect(seen).toEqual([outcome]);
      const cost = claw.hit!.guard * STAMINA.guardCost;
      const overflow = claw.hit!.damage * Math.max(0, 1 - start / cost);
      expect(hp.hp).toBeCloseTo(PLAYER.hp - overflow, 6);
      expect(s.value).toBeCloseTo(Math.max(0, start - claw.hit!.guard * STAMINA.guardCost), 0);
      if (outcome === 'guardBreak') expect(a.move).toBe('guardBreak');
      steps(g, 120);
    }
  });
});

describe('stamina recovers between attacks, and faster with each level of Endurance', () => {
  /** Seconds a bar takes to fill from empty once its delay is over. */
  const fill = (regen: number | undefined, max = 100): number => {
    const s: Stamina = { value: 0, max, delay: 0, regen };
    let frames = 0;
    while (s.value < max && frames < 60 * 60) (tickStamina(s, 'idle', dt), frames++);
    return frames / SIM.hz;
  };

  it('a first-level investigator refills in about three seconds, and Endurance improves the rate', () => {
    expect(fill(undefined)).toBeGreaterThan(3);
    expect(fill(undefined)).toBeLessThan(3.2);
    expect(staminaRegen(0)).toBe(STAMINA.regen);
    expect(staminaRegen(LEVELS.endurance.max)).toBeCloseTo(STAMINA.regen + levelWorth(LEVELS.endurance.max) * LEVELS.endurance.regen!, 6);
    for (let n = 1; n <= LEVELS.endurance.max; n++) expect(staminaRegen(n)).toBeGreaterThan(staminaRegen(n - 1));
  });

  it('a set rate is the one used, and a bar without one takes the start\'s', () => {
    expect(fill(60)).toBeLessThan(fill(undefined));
    expect(fill(staminaRegen(0))).toBeCloseTo(fill(undefined), 6);
  });

  it('rolls chained at their earliest cancel or their full duration still drain the bar', () => {
    const roll = PLAYER_MOVES.roll;
    expect(STAMINA.regenDelay).toBeGreaterThanOrEqual(roll.frames);
    const s = bar(100);
    let rolls = 0;
    while (s.value > 0) {
      spend(s, roll.stamina!);
      rolls++;
      for (let f = 0; f < roll.cancel!; f++) tickStamina(s, 'idle', dt); // the next roll as soon as the last may be cut short
    }
    expect(rolls).toBeLessThanOrEqual(6);
    const full = bar(100);
    for (let n = 0; n < 4; n++) {
      spend(full, roll.stamina!);
      for (let f = 0; f < roll.frames; f++) tickStamina(full, 'idle', dt); // or as it ends
    }
    expect(full.value).toBeCloseTo(100 - 4 * roll.stamina!, 6);
  });

  it('levelling Endurance sets how fast the investigator regains stamina, and a save keeps it', () => {
    const g = createGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    g.player.levels.endurance = 5;
    applyLevels(g);
    expect(s.regen).toBeCloseTo(STAMINA.regen + 5 * LEVELS.endurance.regen!, 6);
    expect(s.max).toBe(PLAYER.stamina + 5 * LEVELS.endurance.stamina!);
  });

  it('preserves an existing attack debt when levels refresh resources', () => {
    const g = createGame();
    const s = g.ecs.c.stamina.get(g.player.id)!;
    s.value = -9;
    g.player.levels.endurance = 5;
    applyLevels(g);
    expect(s.value).toBe(-9);
    expect(s.max).toBe(PLAYER.stamina + 5 * LEVELS.endurance.stamina!);
    s.value = 1;
    g.player.levels.endurance = 0;
    applyLevels(g);
    expect(s.value).toBe(0);
  });
});
