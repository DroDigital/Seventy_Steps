/**
 * A body that goes through another (2027-01-02, MoveDef's `passes`): the being from beyond drifts through the investigator's "supposedly solid body" and comes to rest
 * behind him, neither pushing him before it nor stopped by him, and is solid again once it has gone through.
 */
import { describe, expect, it } from 'vitest';
import { emptyInput } from '../src/core/input';
import { createGame, stepGame } from '../src/systems/game';

/** It drifts at him from `gap` metres straight ahead. Returns where each was and is, along its way, and the harm done. */
function drift(gap: number): { it: number; him: number; harm: number; hits: number; aside: number } {
  const g = createGame({ creature: 'being_from_beyond' });
  const c = g.ecs.c;
  const id = [...c.brain.keys()][0];
  const [me, foe] = [c.transform.get(g.player.id)!, c.transform.get(id)!];
  Object.assign(foe.pos, { x: me.pos.x, z: me.pos.z + gap });
  foe.yaw = Math.PI; // toward him: -z
  const was = { x: me.pos.x, z: me.pos.z };
  g.mind.sanity = 10; // (it is seen, and sees, only past the edge)
  Object.assign(c.brain.get(id)!, { state: 'engage', target: g.player.id, cooldown: 1e6 });
  const a = c.actor.get(id)!;
  Object.assign(a, { move: 'being_drift', frame: 0, dir: { x: 0, z: -1 } });
  const hp = c.health.get(g.player.id)!;
  hp.hp = hp.max = 1000;
  let hits = 0;
  g.events.on('Hit', (e: { target: number }) => void (hits += e.target === g.player.id ? 1 : 0));
  for (let i = 0; i < a.moves.being_drift.frames - 1 && a.move === 'being_drift'; i++) stepGame(g, emptyInput());
  return { it: was.z - foe.pos.z, him: was.z - me.pos.z, harm: 1000 - hp.hp, hits, aside: Math.abs(me.pos.x - was.x) };
}

describe('a body that goes through another', () => {
  it('comes to rest behind him, from wherever it may begin', () => {
    for (const gap of [1.5, 3, 4.9]) {
      const d = drift(gap);
      expect(d.it, `from ${gap} m`).toBeGreaterThan(0.9);
      expect(Math.abs(d.him) + d.aside, `from ${gap} m`).toBeLessThan(0.9); // (the blow itself moves him a little)
    }
  });

  it('touches him once as it goes', () => {
    const d = drift(3);
    expect(d.harm).toBeGreaterThan(0);
    expect(d.hits).toBe(1);
  });
});
