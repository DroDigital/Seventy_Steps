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
import { createWorldGame } from '../src/systems/game';
import { worldLayout } from '../src/world/placements';
import { BOUGHS } from '../src/data/boughTuning';
import { boughsOf } from '../src/render/atm/boughs';
import { place, steps } from './helpers';
import { goTo, run } from './worldHelpers';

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

  it('lets go of the investigator at the well\'s rim: no one is held against its stones', () => {
    const { g, colour, fight, moves } = stage();
    for (const e of g.ecs.c.combatant.keys()) if (e !== colour && e !== g.player.id) place(g, e, -12, -12, 0);
    fight.arena = { ...fight.arena, x: 0, z: 0 };
    const rim = moves.colour_draw.pull!.rim!;
    expect(rim).toBeGreaterThanOrEqual(2.75 + 0.4 + 0.5); // the well's stones, the investigator's own breadth, and room to turn
    place(g, colour, 0, 10, Math.PI);
    place(g, g.player.id, rim - 0.2, 0, 0); // already at the rim
    startMove(g.ecs.c.actor.get(colour)!, 'colour_draw');
    steps(g, moves.colour_draw.frames - 1);
    expect(g.ecs.c.transform.get(g.player.id)!.pos.x).toBeCloseTo(rim - 0.2, 1); // not drawn further in
    place(g, g.player.id, 6, 0, 0);
    startMove(g.ecs.c.actor.get(colour)!, 'colour_draw');
    steps(g, moves.colour_draw.frames - 1);
    const x = g.ecs.c.transform.get(g.player.id)!.pos.x;
    expect(x).toBeLessThan(5.5); // drawn in...
    expect(x).toBeGreaterThan(rim - 0.1); // ...and left at the rim, a step at most within it
  });
});

describe('in its own yard', () => {
  const yard = () => {
    const g = createWorldGame();
    const a = worldLayout().arenas.find((x) => x.bosses[0] === 'colour_out_of_space')!;
    goTo(g, a.x + 8, a.z, 0);
    run(g, 30);
    const colour = [...g.ecs.c.fight].find(([, f]) => f.id === 'colour_out_of_space')![0];
    return { g, a, colour, fight: g.ecs.c.fight.get(colour)! };
  };

  it('has a well at the heart of its fight, and the shaft clears the well\'s own stones all the way round', () => {
    const { g, a, colour, fight } = yard();
    expect(a.well).toBe(true);
    expect([fight.arena.x, fight.arena.z]).toEqual([a.x, a.z]);
    const sw = g.ecs.c.actor.get(colour)!.moves.colour_shaft.sweep!;
    for (let f = sw.window[0]; f < sw.window[1]; f += 3) {
      const { from, to } = beamLine(g, colour, sw, f);
      expect(from.y).toBeGreaterThan(a.y + 0.9); // above the rim of the well's collider (world/arenaPlace.ts)
      expect(Math.hypot(to.x - from.x, to.z - from.z)).toBeGreaterThan(a.radius * 0.5); // not cut off at its mouth: it reaches out over the yard
    }
  });

  it('moves the yard\'s boughs a little while it waits, wholly while its fight is on, and not once it has fallen', () => {
    const { g, a, colour, fight } = yard();
    fight.engaged = false;
    expect(boughsOf(g)).toEqual({ x: a.x, z: a.z, reach: BOUGHS.yards.colour_out_of_space, want: BOUGHS.calm });
    fight.engaged = true;
    expect(boughsOf(g)!.want).toBe(1);
    g.ecs.c.health.get(colour)!.hp = 0;
    expect(boughsOf(g)).toBeNull();
  });
});
