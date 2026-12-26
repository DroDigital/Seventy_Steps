/**
 * An opening earned is the hand's to take (round 60 for a shot; 2026-12-26 for fire): what burns on the ground, a flask that lands and what goes up
 * of it hurt a foe held open and leave it so, and the blow that follows is the critical one.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { STANCE } from '../src/data/bossStance';
import { PLAYER_MOVES } from '../src/data/moves';
import { SALTS } from '../src/data/salts';
import { startMove } from '../src/systems/actions';
import { strike, type Blow } from '../src/systems/combat';
import { spawnPool } from '../src/systems/hazards';
import { loose } from '../src/systems/projectiles';
import { flareUp } from '../src/systems/saltedFire';
import { bossGame, calm, engage, type BossGame } from './bossHelpers';
import { steps } from './helpers';
import { record } from './worldHelpers';

const FLASK = PLAYER_MOVES.throw.volley!;
const HEAVY: Blow = { damage: 10, poise: 34, guard: 0, hitstop: 0, parryable: false, interrupts: false };

/** The horror's stance broken this moment by a heavy blow. */
function broken(): BossGame {
  const b = bossGame('dr_munoz');
  engage(b);
  calm(b);
  const c = b.g.ecs.c;
  Object.assign(c.actor.get(b.boss)!, { move: null, frame: 0 });
  c.poise.get(b.boss)!.value = 1;
  startMove(c.actor.get(b.g.player.id)!, 'heavy1');
  expect(strike(b.g, b.g.player.id, b.boss, HEAVY)).toBe('stagger');
  Object.assign(c.actor.get(b.g.player.id)!, { move: null, frame: 0 });
  return b;
}

describe('a horror held open by its broken stance', () => {
  let b: BossGame;
  const hp = (): number => b.g.ecs.c.health.get(b.boss)!.hp;
  beforeEach(() => { b = broken(); });

  /** It is open still, and a heavy blow into it weighs what a critical one does. */
  function expectHeld(): void {
    const c = b.g.ecs.c;
    expect(c.actor.get(b.boss)!.move).toBe('parried');
    expect(c.poise.get(b.boss)!.broken).toBe(true);
    startMove(c.actor.get(b.g.player.id)!, 'heavy1');
    const was = hp();
    expect(strike(b.g, b.g.player.id, b.boss, HEAVY)).toBe('riposte');
    expect(was - hp()).toBeCloseTo(10 * STANCE.critical);
  }

  it('is held through the burning oil it stands in', () => {
    const hits = record(b.g, 'Hit');
    const was = hp();
    spawnPool(b.g, b.g.player.id, 'player', b.g.ecs.c.transform.get(b.boss)!.pos, FLASK.pool!);
    steps(b.g, FLASK.pool!.tick + 2);
    expect(hits.filter((h) => h.lingering && h.target === b.boss).map((h) => h.outcome)).toEqual(['hit', 'hit']);
    expect(hp()).toBeLessThan(was);
    expectHeld();
  });

  it('is held under a flask that breaks on it', () => {
    const hits = record(b.g, 'Hit');
    const { x, y, z } = b.g.ecs.c.transform.get(b.boss)!.pos;
    loose(b.g, b.g.player.id, { x, y: y + 1.2, z: z + 1.5 }, { x: 0, y: 0, z: -FLASK.speed }, { ...FLASK, pool: undefined });
    for (let i = 0; i < 20 && !hits.length; i++) steps(b.g, 1);
    expect(hits.map((h) => [h.target, h.outcome])).toEqual([[b.boss, 'hit']]);
    expectHeld();
  });

  it('is held as a salted flask goes up beside it', () => {
    const hits = record(b.g, 'Hit');
    const salt = (Object.keys(SALTS) as (keyof typeof SALTS)[]).find((id) => SALTS[id].burst)!;
    const { x, y, z } = b.g.ecs.c.transform.get(b.boss)!.pos;
    flareUp(b.g, { owner: b.g.player.id, faction: 'player', vel: { x: 0, y: -1, z: 0 }, radius: FLASK.radius, damage: 0, poise: 0, life: 1, lob: true, conjured: false, passed: [], salt }, { x, y, z: z + 1 });
    expect(hits.map((h) => [h.target, h.outcome])).toEqual([[b.boss, 'hit']]);
    expectHeld();
  });
});
