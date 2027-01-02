/**
 * The proving ground walked (2027-01-01, docs/CHAMBERS.md §3 nav): from the entrance to every floor of every chamber and back, by a body that the true colliders push and the layout's own floors
 * carry, along what `nav` tells it. Ladders are climbed from where one gets on to where one gets off, lifts ridden from stop to stop, drops fallen.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import { PROVING } from '../src/data/plans/proving';
import { BY, navPoint, nodeAt, nodesTo, reached, wayTo } from '../src/world/chambers/nav';
import { go, goals, lay, placeOf, say, walkTo, type Place } from './chambersKit';

let p: Place;
beforeAll(() => { p = placeOf(lay(PROVING)); });

describe('the proving ground', () => {
  it('has no faults', () => {
    expect(p.d.errors).toEqual([]);
    expect(p.d.rooms.length).toBe(PROVING.chambers.length);
    expect(p.d.chambers!.ways.length).toBe(PROVING.ways.length);
  });

  it('is walked from the entrance to every floor of every chamber, and back', () => {
    const door = p.d.chambers!.ways[0]!;
    const start = nodeAt(p.nav, door.x, door.sill, door.z);
    const [to, back] = [reached(p.nav, [start], BY.all), reached(p.nav, [start], BY.all, { back: true })];
    const wrong: string[] = [];
    const come = new Set<string>();
    for (const g of goals(p)) {
      if (!to[g.n] || !back[g.n]) {
        wrong.push(`${g.what}: ${say(navPoint(p.nav, g.n))} ${to[g.n] ? 'cannot be left' : 'cannot be come to'}`);
        continue;
      }
      const out = go(p, start, g.n);
      if (out) wrong.push(`to ${g.what}: ${out}`);
      const home = go(p, g.n, start);
      if (home) wrong.push(`back from ${g.what}: ${home}`);
      come.add(g.what.split('/')[0]!);
    }
    expect(wrong).toEqual([]);
    expect(come.size).toBe(PROVING.chambers.length);
  });

  it('is walked by a foe between any two places of one piece of the net, straight where it is straight', () => {
    const { nav } = p;
    const wrong: string[] = [];
    let walked = 0;
    for (let k = 0; k < 400; k++) {
      const [a, b] = [Math.floor((k * 7919.7) % nav.n), Math.floor((k * 104729.3 + 1234) % nav.n)];
      if (nav.part[a] !== nav.part[b]) continue;
      const at = navPoint(nav, a);
      const list = wayTo(nav, at, navPoint(nav, b));
      if (!list) {
        wrong.push(`no way from ${say(at)} to ${say(navPoint(nav, b))}`);
        continue;
      }
      walked++;
      for (const s of list) {
        const off = walkTo(p, at, s, false);
        if (off > 0.35) {
          wrong.push(`${say(navPoint(nav, a))} to ${say(navPoint(nav, b))}: stopped at ${say(at)}, ${off.toFixed(2)} m short of ${say(s)}`);
          break;
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(walked).toBeGreaterThan(60);
  });

  it('is found through quickly', () => {
    const { nav } = p;
    nodesTo(nav, 0, 1);
    const t = performance.now();
    let n = 0;
    for (let k = 0; k < 300; k++) if (nodesTo(nav, Math.floor((k * 7919.7) % nav.n), Math.floor((k * 104729.3 + 1234) % nav.n), { by: BY.all })) n++;
    expect(n).toBeGreaterThan(100);
    expect((performance.now() - t) / 300).toBeLessThan(25); // (two or three milliseconds on a free machine)
  });
});
