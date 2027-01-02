/**
 * The walls of a laid plan hold (2027-01-01, docs/CHAMBERS.md §3): a body as broad as the investigator's is pressed by the game's own `resolveCapsule` against every wall of every chamber of the
 * proving ground at every storey, straight on and aslant, into its corners, and along the edge of every deck, stair and pit. It never comes to stand in the solid, and a foe never goes over an edge.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { CHAMBER } from '../src/data/chambers';
import { PROVING } from '../src/data/plans/proving';
import { inside, nearestOn } from '../src/world/chambers/outline';
import { along, body, foesOver, lay, placeOf, pressEdges, pressWalls, R, say, step, type Place } from './chambersKit';

let p: Place;
beforeAll(() => { p = placeOf(lay(PROVING)); });

describe('the walls of the proving ground', () => {
  it('hold whoever is pressed against them, at every storey', () => {
    const { through, pressed } = pressWalls(p, 0.5);
    expect(through).toEqual([]);
    expect(pressed).toBeGreaterThan(4000);
  });

  it('leave a body its whole breadth of room before them, where nothing stands against them', () => {
    for (const c of p.d.chambers!.list) {
      if (c.features.length || c.masses.length) continue;
      for (const s of along(c.outline, 1.5)) {
        const at = body(p, s.x, s.z, s.out, c.floor);
        if (!at) continue;
        for (let k = 0; k < 8; k++) step(p, at, s.out.x * 0.1, s.out.z * 0.1, false);
        if (!inside(c.outline, at.x, at.z)) continue; // (gone into a doorway)
        const on = nearestOn(c.outline, at.x, at.z);
        if (c.mouths.some((m) => Math.hypot(m.x - on.x, m.z - on.z) < p.d.chambers!.ways[m.way]!.wide / 2 + 0.1)) continue; // (the opening's own line is no wall)
        expect(on.d, `${c.def.id} at ${say({ x: s.x, y: c.floor, z: s.z })}`).toBeGreaterThan(R - 0.06);
      }
    }
  });
});

describe('the edges of the proving ground\'s decks', () => {
  it('hold a foe', () => {
    const { over, pressed } = foesOver(p, 0.7);
    expect(over).toEqual([]);
    expect(pressed).toBeGreaterThan(150);
  });

  it('hold the investigator where there is a rail, and let them go over where there is none', () => {
    const all = pressEdges(p, 0.7, true);
    const wrong = all.flatMap((e) => [
      ...(e.ok ? [] : [`${e.what}: into the solid at ${say(e.at)}`]),
      ...(e.is === 'rail' && e.at.y < e.from.y - 1.2 ? [`${e.what}: over its rail, to ${say(e.at)}`] : []),
    ]);
    expect(wrong).toEqual([]);
    expect(all.filter((e) => e.at.y < e.from.y - CHAMBER.step - 0.05).length).toBeGreaterThan(20);
  });
});
