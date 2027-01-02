/** 2026-12-23, the HUD answers: a press that cannot be met says what was wanting, what calls for a key, how near a level is, and what a run of kills pays. */

import { describe, expect, it } from 'vitest';
import type { Game, GameEvents } from '../src/systems/components';
import type { ActionId } from '../src/systems/inputBuffer';
import { GUN, HURT, LEVELS } from '../src/data/tuning';
import { LEVEL_IDS, nextLevelCost } from '../src/systems/levels';
import { createRun } from '../src/ui/damageTally';
import { callsForReagent, callsForReload, levelShare } from '../src/ui/hudCalls';
import { press, scriptedGame, steps } from './helpers';
import { stepGame } from '../src/systems/game';

/** What was refused as `action` was pressed once and let play out. */
function refusedBy(action: Exclude<ActionId, 'rhythm'>, set: (g: Game) => void): GameEvents['Refused'][] {
  const { g } = scriptedGame();
  set(g);
  const log: GameEvents['Refused'][] = [];
  g.events.on('Refused', (e) => log.push(e));
  stepGame(g, press(action));
  steps(g, 5);
  return log;
}

const stamina = (g: Game) => g.ecs.c.stamina.get(g.player.id)!;

describe('a press that cannot be met', () => {
  it('says which dose or flask was wanting, once for each press', () => {
    expect(refusedBy('heal', (g) => (g.player.reagent = 0)).map((e) => e.want)).toEqual(['reagent']);
    expect(refusedBy('item', (g) => (g.player.laudanum = 0)).map((e) => e.want)).toEqual(['laudanum']);
    expect(refusedBy('throw', (g) => (g.player.oil = 0)).map((e) => e.want)).toEqual(['oil']);
  });

  it('says it was the breath when a blow or a roll is asked of an empty bar', () => {
    const spent = (g: Game): void => void Object.assign(stamina(g), { value: -20, delay: 60 });
    expect(refusedBy('light', spent).map((e) => e.want)).toEqual(['stamina']);
    expect(refusedBy('dodge', spent).map((e) => e.want)).toEqual(['stamina']);
  });

  it('says nothing when the press is met', () => {
    expect(refusedBy('light', () => undefined)).toEqual([]);
    expect(refusedBy('heal', (g) => (g.player.reagent = 1))).toEqual([]);
  });
});

describe('what the HUD calls for', () => {
  it('calls for Reagent below the line the heart is heard at, while a dose is left and none is being taken', () => {
    const { g } = scriptedGame();
    const h = g.ecs.c.health.get(g.player.id)!;
    g.player.reagent = 2;
    expect(callsForReagent(g)).toBe(false);
    h.hp = h.max * (HURT.low - 0.05);
    expect(callsForReagent(g)).toBe(true);
    g.ecs.c.actor.get(g.player.id)!.move = 'inject';
    expect(callsForReagent(g)).toBe(false);
    g.ecs.c.actor.get(g.player.id)!.move = null;
    g.player.reagent = 0;
    expect(callsForReagent(g)).toBe(false);
    [g.player.reagent, h.hp] = [2, 0]; // struck down: nothing is asked of them
    expect(callsForReagent(g)).toBe(false);
  });

  it('calls for a reload when the cylinder is empty and there are rounds to fill it', () => {
    const { g } = scriptedGame();
    [g.player.ammo, g.player.rounds] = [1, 6];
    expect(callsForReload(g)).toBe(false);
    g.player.ammo = 0;
    expect(callsForReload(g)).toBe(true);
    g.ecs.c.actor.get(g.player.id)!.move = 'reload';
    expect(callsForReload(g)).toBe(false);
    g.ecs.c.actor.get(g.player.id)!.move = null;
    g.player.rounds = 0;
    expect(callsForReload(g)).toBe(false);
    expect(GUN.chamber).toBeGreaterThan(0);
  });

  it('measures the Echoes held against the cheapest level left to buy, and has nothing to say when none is', () => {
    const { g } = scriptedGame();
    g.player.levels.vigour = 4; // dearer than the others
    const least = Math.min(...LEVEL_IDS.map((id) => nextLevelCost(g, id)));
    expect(levelShare(g, 0)).toBe(0);
    expect(levelShare(g, least / 2)).toBeCloseTo(0.5);
    expect(levelShare(g, least * 3)).toBe(1);
    for (const id of LEVEL_IDS) g.player.levels[id] = LEVELS[id].max;
    expect(levelShare(g, 1e6)).toBeNull();
  });
});

describe('a run that adds up', () => {
  it('gathers what comes within its time into one number, which holds, fades and begins again', () => {
    const run = createRun(1000, 500);
    expect(run.total(0)).toEqual([0, 0]);
    run.add(30, 100);
    run.add(12, 900);
    expect(run.total(1500)).toEqual([42, 1]);
    expect(run.total(2150)[1]).toBeCloseTo(0.5);
    expect(run.total(2400)).toEqual([0, 0]);
    run.add(7, 2500);
    expect(run.total(2500)).toEqual([7, 1]);
  });
});
