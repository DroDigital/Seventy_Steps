/**
 * The Colour's blows that stand at the well (2026-12-06, docs/creature_models/colour_out_of_space.md): its shaft and its drawing
 * are done from the heart of its fight (the middle of the arena it holds), wherever its body has wandered; a body that holds no
 * arena does them from where it is.
 */

import { describe, expect, it } from 'vitest';
import { getEntity } from '../src/data/registry';
import { startMove } from '../src/systems/actions';
import { spawnCreature } from '../src/systems/creatures';
import { createGame } from '../src/systems/game';
import { beamLine, blowOrigin } from '../src/systems/strikes';
import { place, steps } from './helpers';

const stage = () => {
  const g = createGame();
  const colour = spawnCreature(g, 'colour_out_of_space', { x: 40, z: 40, yaw: 0 })!;
  g.ecs.c.brain.delete(colour);
  const fight = g.ecs.c.fight.get(colour)!;
  return { g, colour, fight, moves: g.ecs.c.actor.get(colour)!.moves };
};

describe('the blows that stand at the well', () => {
  it('names the heart on the shaft, its return and the drawing, and on no other blow of the Colour', () => {
    const { moves } = stage();
    expect(moves.colour_shaft.sweep?.heart).toBe(true);
    expect(moves.colour_shaft_2.sweep?.heart).toBe(true);
    expect(moves.colour_draw.pull?.heart).toBe(true);
    expect(moves.colour_column.sweep?.heart).toBeUndefined();
    expect(moves.colour_globules).toBeUndefined();
    expect(getEntity('colour_out_of_space')!.bossScript!.phases.every((p) => p.attacks.every((a) => (a.id as string) !== 'colour_globules'))).toBe(true);
  });

  it('sweeps from the middle of its arena, not from the body, and all the way round', () => {
    const { g, colour, fight, moves } = stage();
    place(g, colour, 48, 46, 1); // it has wandered eight metres off
    const sw = moves.colour_shaft.sweep!;
    const first = beamLine(g, colour, sw, sw.window[0]);
    const last = beamLine(g, colour, sw, sw.window[1] - 1);
    for (const line of [first, last]) {
      expect(line.from.x).toBeCloseTo(fight.arena.x, 5);
      expect(line.from.z).toBeCloseTo(fight.arena.z, 5);
    }
    expect(Math.abs(sw.arc[1] - sw.arc[0])).toBe(360);
    const own = beamLine(g, colour, moves.colour_column.sweep!, moves.colour_column.sweep!.window[0]);
    expect(own.from.x).toBeCloseTo(48, 5); // its arms are its body's
  });

  it('does them from the body where it holds no arena', () => {
    const { g, colour } = stage();
    place(g, colour, 48, 46, 0);
    g.ecs.c.fight.delete(colour);
    expect(blowOrigin(g, colour, true)).toBe(g.ecs.c.transform.get(colour)!.pos);
  });

  it('draws the investigator toward the well and not toward the body, and does not wound', () => {
    const { g, colour, fight, moves } = stage();
    for (const e of g.ecs.c.combatant.keys()) if (e !== colour && e !== g.player.id) place(g, e, -12, -12, 0); // the yard's others out of the way
    fight.arena = { ...fight.arena, x: 0, z: 0 }; // the well in the middle of the test's yard
    place(g, colour, 0, 10, Math.PI); // the body ten metres north of the well
    place(g, g.player.id, 6, 0, 0); // the investigator six metres east of it
    const hp = g.ecs.c.health.get(g.player.id)!.hp;
    const a = g.ecs.c.actor.get(colour)!;
    startMove(a, 'colour_draw');
    const [from, to] = moves.colour_draw.pull!.window;
    steps(g, from);
    const before = { ...g.ecs.c.transform.get(g.player.id)!.pos };
    steps(g, to - from);
    const after = g.ecs.c.transform.get(g.player.id)!.pos;
    expect(Math.hypot(after.x - fight.arena.x, after.z - fight.arena.z)).toBeLessThan(Math.hypot(before.x - fight.arena.x, before.z - fight.arena.z) - 1);
    expect(Math.abs(after.z)).toBeLessThan(0.5); // straight in along the line to the well, not north toward the body
    expect(g.ecs.c.health.get(g.player.id)!.hp).toBe(hp);
    expect(moves.colour_draw.hit).toBeUndefined();
  });
});
