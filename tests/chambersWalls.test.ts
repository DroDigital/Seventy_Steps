/**
 * The walls of a laid plan hold (2027-01-01, docs/CHAMBERS.md §3): a body as broad as the investigator's is pressed by the game's own `resolveCapsule` against every wall of every chamber of the
 * proving ground at every storey, straight on and aslant, into its corners, and along the edge of every deck, stair and pit. It never comes to stand in the solid, never on a floor it did not
 * go to, and a foe never goes over an edge.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { CHAMBER } from '../src/data/chambers';
import { PROVING } from '../src/data/plans/proving';
import { inside, nearestOn, wayOut } from '../src/world/chambers/outline';
import { floorsIn } from '../src/world/chambers/surfaces';
import { lay, held, placeOf, R, step, under, type Place } from './chambersKit';

let p: Place;
beforeAll(() => { p = placeOf(lay(PROVING)); });

/** Places all along an outline, `by` metres apart, each with the way out through the wall there. */
function along(line: readonly { x: number; z: number }[], by: number): { x: number; z: number; out: { x: number; z: number } }[] {
  return line.flatMap((a, i) => {
    const b = line[(i + 1) % line.length]!;
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / by));
    const out = wayOut(line, i);
    return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * (k + 0.5)) / n, z: a.z + ((b.z - a.z) * (k + 0.5)) / n, out }));
  });
}

/** Whether a body may be where it has come to: in the plan, or out by the entrance's doorway. */
function well(at: V3): boolean {
  const door = p.d.chambers!.ways[0]!;
  return held(p.d, at.x, at.z) || Math.hypot(at.x - door.x, at.z - door.z) < 2.5;
}

/** A body set down about a place as near it as there is room for one: its feet on a floor at `y`. */
function body(x: number, z: number, out: { x: number; z: number }, y: number): V3 | null {
  for (const back of [0.45, 0.6, 0.8]) {
    const at = { x: x - out.x * back, y, z: z - out.z * back };
    if (!held(p.d, at.x, at.z) || Math.abs(under(p.d, at) - y) > 0.02) continue;
    const was = { ...at };
    if (step(p, at, 0, 0, false) && Math.hypot(at.x - was.x, at.z - was.z) < 0.25 && Math.abs(at.y - y) < CHAMBER.step) return at;
  }
  return null;
}

describe('the walls of the proving ground', () => {
  it('hold whoever is pressed against them, at every storey', () => {
    const through: string[] = [];
    let pressed = 0;
    for (const c of p.d.chambers!.list) {
      for (const s of along(c.outline, 0.5)) {
        for (const y of [...floorsIn(c, s.x - s.out.x * 0.5, s.z - s.out.z * 0.5)]) {
          if (c.pits.some((q) => q.def.kind === 'chasm' && y <= q.floor + 0.1)) continue; // (nobody lives to stand at the bottom of one)
          for (const turn of [0, 0.9, -0.9]) {
            const at = body(s.x, s.z, s.out, y);
            if (!at) continue;
            pressed++;
            const [dx, dz] = [s.out.x * Math.cos(turn) - s.out.z * Math.sin(turn), s.out.z * Math.cos(turn) + s.out.x * Math.sin(turn)];
            for (let k = 0; k < 22; k++) {
              const ok = step(p, at, dx * 0.1, dz * 0.1, false);
              if (ok && well(at)) continue;
              if (!ok && well(at) && !held(p.d, at.x, at.z)) break; // (out by the entrance)
              through.push(`${c.def.id} at (${s.x.toFixed(2)}, ${y.toFixed(2)}, ${s.z.toFixed(2)}) turned ${turn}: came to (${at.x.toFixed(2)}, ${at.y.toFixed(2)}, ${at.z.toFixed(2)})`);
              break;
            }
          }
        }
      }
    }
    expect(through).toEqual([]);
    expect(pressed).toBeGreaterThan(4000);
  });

  it('leave a body its whole breadth of room before them, where nothing stands against them', () => {
    for (const c of p.d.chambers!.list) {
      if (c.features.length || c.masses.length) continue;
      for (const s of along(c.outline, 1.5)) {
        const at = body(s.x, s.z, s.out, c.floor);
        if (!at) continue;
        for (let k = 0; k < 8; k++) step(p, at, s.out.x * 0.1, s.out.z * 0.1, false);
        if (!inside(c.outline, at.x, at.z)) continue; // (gone into a doorway)
        const on = nearestOn(c.outline, at.x, at.z);
        if (c.mouths.some((m) => Math.hypot(m.x - on.x, m.z - on.z) < p.d.chambers!.ways[m.way]!.wide / 2 + 0.1)) continue; // (the opening's own line is no wall)
        const off = on.d;
        expect(off, `${c.def.id} at (${s.x.toFixed(2)}, ${s.z.toFixed(2)})`).toBeGreaterThan(R - 0.06);
      }
    }
  });
});

describe('the edges of the proving ground\'s decks', () => {
  /** Every edge of every deck and pit that falls away, or has a rail: pressed over from the floor's side. */
  function press(over: boolean, each: (what: string, edge: { is: string; drop: number; y: number }, from: V3, at: V3, ok: boolean) => void): number {
    let n = 0;
    for (const c of p.d.chambers!.list) {
      const edges = [
        ...c.decks.flatMap((d) => d.edges.map((e) => ({ e, what: `${c.def.id}, decks[${d.index}] (${d.def.kind})` }))),
        ...c.pits.flatMap((q) => q.edges.map((e) => ({ e, what: `${c.def.id}, pits[${q.index}] (${q.def.kind})` }))),
      ];
      for (const { e, what } of edges) {
        if (e.is !== 'rail' && e.is !== 'open') continue;
        const long = Math.hypot(e.b.x - e.a.x, e.b.z - e.a.z);
        if (long < 0.3) continue;
        const out = { x: (e.b.z - e.a.z) / long, z: (e.a.x - e.b.x) / long };
        for (let s = Math.min(0.4, long / 2); s < long; s += 0.7) {
          const y = e.ya + ((e.yb - e.ya) * s) / long;
          const [x, z] = [e.a.x + ((e.b.x - e.a.x) * s) / long, e.a.z + ((e.b.z - e.a.z) * s) / long];
          const floor = under(p.d, { x: x - out.x * 0.5, y: y + 0.1, z: z - out.z * 0.5 });
          if (Math.abs(floor - y) > CHAMBER.step) continue;
          const at = body(x, z, out, floor);
          if (!at) continue;
          const from = { ...at };
          n++;
          let ok = true;
          for (let k = 0; k < 14 && ok; k++) ok = step(p, at, out.x * 0.1, out.z * 0.1, over);
          each(`${what} at (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`, { is: e.is, drop: e.drop, y }, from, at, ok);
        }
      }
    }
    return n;
  }

  it('hold a foe', () => {
    const over: string[] = [];
    const n = press(false, (what, e, from, at, ok) => {
      if (!ok || at.y < from.y - 1.2) over.push(`${what}, ${e.is}: from (${from.x.toFixed(2)}, ${from.y.toFixed(2)}, ${from.z.toFixed(2)}) came to (${at.x.toFixed(2)}, ${at.y.toFixed(2)}, ${at.z.toFixed(2)})`);
    });
    expect(over).toEqual([]);
    expect(n).toBeGreaterThan(150);
  });

  it('hold the investigator where there is a rail, and let them go over where there is none', () => {
    const wrong: string[] = [];
    let went = 0;
    press(true, (what, e, from, at, ok) => {
      const fell = at.y < from.y - Math.max(CHAMBER.step, 0.5);
      if (!ok) wrong.push(`${what}: into the solid at (${at.x.toFixed(2)}, ${at.y.toFixed(2)}, ${at.z.toFixed(2)})`);
      if (e.is === 'rail' && fell && at.y < from.y - 1.2) wrong.push(`${what}: over its rail, to ${at.y.toFixed(2)}`);
      if (fell) went++;
    });
    expect(wrong).toEqual([]);
    expect(went).toBeGreaterThan(20);
  });
});
