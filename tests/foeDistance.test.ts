/**
 * Those that work from afar keep their distance between one shot and the next (2026-12-26: with nothing but the rest after a shot to hold them, they
 * counted as ready for their hands, and walked in at the investigator), and come on where something stands in the way of the shot; those whose
 * hands reach their ring still dart in.
 */
import { describe, expect, it } from 'vitest';
import { distXZ } from '../src/core/geom';
import { emptyInput } from '../src/core/input';
import { ENTITIES } from '../src/data/registry';
import type { Game } from '../src/systems/components';
import { creatureModel, spawnCreature, toCombatant } from '../src/systems/creatures';
import { isAfar, keepsOff } from '../src/systems/foeChoice';
import { createGame, stepGame } from '../src/systems/game';
import { place } from './helpers';
import { record } from './worldHelpers';

const brainOf = (id: string) => toCombatant(ENTITIES.find((e) => e.id === id)!).brain!;
const STAND_OFF = ENTITIES.filter((e) => e.tier !== 'ally' && !e.bossScript && e.behavior.attacks.length && toCombatant(e).brain?.own && keepsOff(toCombatant(e).brain!)).map((e) => e.id);

/** `n` of them hunt an investigator who stands still and cannot die, from 10 m off. */
function hunted(id: string, n: number, seed = 1): { g: Game; foes: number[] } {
  const g = createGame({ creature: id, seed });
  const c = g.ecs.c;
  Object.assign(c.health.get(g.player.id)!, { immortal: true, max: 1e7, hp: 1e7 });
  place(g, g.player.id, 0, 5, Math.PI);
  const first = [...c.model].find(([, m]) => m === creatureModel(id))![0];
  const foes = [first, ...Array.from({ length: n - 1 }, () => spawnCreature(g, id, { x: 0, z: 0, yaw: 0 })!)];
  foes.forEach((e, i) => {
    const a = Math.PI + (i - (n - 1) / 2) * 0.9;
    place(g, e, 10 * Math.sin(a), 5 + 10 * Math.cos(a), a + Math.PI);
    Object.assign(c.brain.get(e)!, { state: 'engage', target: g.player.id, aware: 1 });
  });
  return { g, foes };
}

describe('the enemies that work from afar', () => {
  it('are the casters, the Mi-Go and the thieves of the mind, and none that darts in', () => {
    expect([...STAND_OFF].sort()).toEqual(['dagon_priest', 'mi_go', 'moon_bog_wraith', 'serpent_man', 'venusian_man_lizard', 'yekubian', 'yithian']);
  });

  for (const id of STAND_OFF) {
    it(`${id}: alone or three together, stays in its ring for a minute, and shoots`, () => {
      const near = brainOf(id).params.range[0];
      for (const n of [1, 3]) {
        const { g, foes } = hunted(id, n);
        const c = g.ecs.c;
        let [inside, shots, all] = [0, 0, 0];
        for (let i = 0; i < 3600; i++) {
          stepGame(g, emptyInput());
          if (g.player.held) continue; // (the wraith has hold of him: it is where he is)
          for (const e of foes) {
            const a = c.actor.get(e)!;
            if (a.move && a.frame === 1 && isAfar(a.move)) shots++;
            if (distXZ(c.transform.get(e)!.pos, c.transform.get(g.player.id)!.pos) < near - 0.25) inside++;
            all++;
          }
        }
        expect(inside / all, `${n}: the share of the time it stands nearer than ${near} m`).toBeLessThan(0.15); // (the wraith's beckoning draws the investigator to it)
        expect(shots, `${n}: shots`).toBeGreaterThan(12);
      }
    });
  }

  it('strike with their hands who closes in on them, resting from a shot or not', () => {
    const { g, foes: [e] } = hunted('yithian', 1);
    const hits = record(g, 'Hit');
    place(g, e, 0, 2.5, 0);
    Object.assign(g.ecs.c.brain.get(e)!, { cooldown: 0, loosens: 1e6 });
    for (let i = 0; i < 120 && !hits.length; i++) stepGame(g, emptyInput());
    expect(hits.some((h) => h.attacker === e && h.target === g.player.id)).toBe(true);
  });

  it('come on, and do not wait, where a wall stands between', () => {
    const { g, foes: [e] } = hunted('mi_go', 1);
    const c = g.ecs.c;
    g.world.colliders.push({ kind: 'box', min: { x: -1.5, y: 0, z: -0.3 }, max: { x: 1.5, y: 6, z: 0.3 } });
    Object.assign(c.brain.get(e)!, { cooldown: 0, loosens: 1e6 });
    place(g, e, 0, -4, 0);
    const was = distXZ(c.transform.get(e)!.pos, c.transform.get(g.player.id)!.pos);
    for (let i = 0; i < 20; i++) stepGame(g, emptyInput());
    expect(distXZ(c.transform.get(e)!.pos, c.transform.get(g.player.id)!.pos)).toBeLessThan(was);
  });

  it('one whose hands reach the ring it keeps darts in between its shots', () => {
    const { g, foes: [e] } = hunted('innsmouth_hybrid', 1);
    const blows = new Set<string>();
    for (let i = 0; i < 3600; i++) {
      stepGame(g, emptyInput());
      const move = g.ecs.c.actor.get(e)!.move;
      if (move?.startsWith('hybrid_') && !isAfar(move)) blows.add(move);
    }
    expect(blows.size).toBeGreaterThan(0);
  });
});
