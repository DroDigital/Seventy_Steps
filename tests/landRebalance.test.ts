/**
 * The land's rebalance (2026-12-29, docs/REBALANCE.md "The land's rebalance"): a creature carries its own blow through a light cut in the last frames of its
 * wind-up, and those who hunt in company take their turns.
 */

import { describe, expect, it } from 'vitest';
import type { Entity } from '../src/core/ecs';
import { NERVE } from '../src/data/foeNerve';
import { AI, SIM } from '../src/data/tuning';
import { startMove } from '../src/systems/actions';
import { strike, type Blow } from '../src/systems/combat';
import type { Game } from '../src/systems/components';
import { ENTITIES } from '../src/data/registry';
import { creatureModel, spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { place, steps } from './helpers';

const foeOf = (g: Game, id: string): Entity => [...g.ecs.c.model].find(([, m]) => m === creatureModel(id))![0];
const CUT: Blow = { damage: 5, poise: 500, guard: 0, hitstop: 0, parryable: false, interrupts: false };

/** A creature at frame `before` ahead of its own blow's fall, cut by the investigator with `move`. */
function cutAt(before: number, move: string): { still: boolean; hurt: boolean } {
  const g = createGame({ creature: 'ghoul' });
  const foe = foeOf(g, 'ghoul');
  g.ecs.c.brain.delete(foe);
  place(g, g.player.id, 4, -7.5, Math.PI);
  const a = g.ecs.c.actor.get(foe)!;
  const [id, def] = Object.entries(a.moves).find(([, m]) => (m.hit?.window[0] ?? 0) > NERVE.ghoul + 4)!;
  startMove(a, id);
  a.frame = def.hit!.window[0] - before;
  startMove(g.ecs.c.actor.get(g.player.id)!, move);
  const h = g.ecs.c.health.get(foe)!;
  h.hp = h.max;
  strike(g, g.player.id, foe, CUT);
  return { still: a.move === id, hurt: h.hp < h.max };
}

describe('what a creature carries through a cut (data/foeNerve.ts)', () => {
  it('keeps its blow in the last frames of its wind-up against a light one, and is hurt by it all the same', () => {
    expect(cutAt(NERVE.ghoul - 1, 'light1')).toEqual({ still: true, hurt: true });
    expect(cutAt(1, 'light1')).toEqual({ still: true, hurt: true });
  });

  it('gives way to the same blow before that, and to a heavy one at any frame', () => {
    expect(cutAt(NERVE.ghoul + 2, 'light1').still).toBe(false);
    expect(cutAt(2, 'heavy1').still).toBe(false);
  });

  it('names creatures that are, and none that is a horror', () => {
    for (const id of Object.keys(NERVE)) {
      const def = ENTITIES.find((e) => e.id === id);
      expect(def, id).toBeDefined();
      expect(['lesser', 'greater'], id).toContain(def!.tier);
    }
  });
});

describe('the pace of a pack (AI.company)', () => {
  /** Blows begun a creature, in twenty seconds, by `n` ghouls about one who cannot die. */
  function pace(n: number): { each: number; company: number | undefined } {
    const g = createGame({ creature: 'ghoul' });
    const me = g.player.id;
    g.ecs.c.health.get(me)!.immortal = true;
    place(g, me, 4, -7, Math.PI);
    for (let i = 1; i < n; i++) spawnCreature(g, 'ghoul', { x: 4 + 1.6 * i, z: -9, yaw: 0 });
    const foes = [...g.ecs.c.model].filter(([, m]) => m === creatureModel('ghoul')).map(([id]) => id);
    expect(foes.length).toBe(n);
    let begun = 0;
    const last = new Map<Entity, string | null>();
    for (let i = 0; i < 20 * SIM.hz; i++) {
      steps(g, 1);
      for (const id of foes) {
        const a = g.ecs.c.actor.get(id)!;
        const move = a.move !== null && a.moves[a.move]?.hit ? a.move : null;
        if (move && last.get(id) !== move) begun++;
        last.set(id, move);
      }
    }
    return { each: begun / n, company: g.ecs.c.brain.get(foes[0])!.company };
  }

  it('counts who hunts the same person, and each of three strikes less often than one alone', () => {
    const [one, three] = [pace(1), pace(3)];
    expect(one.company).toBe(1);
    expect(three.company).toBe(3);
    expect(three.each).toBeLessThan(one.each);
    expect(AI.company[0]).toBeLessThan(AI.company[1]);
    expect(AI.company[2]).toBeGreaterThan(AI.company[1]);
  });
});
