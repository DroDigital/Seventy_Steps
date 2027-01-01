/**
 * The proving ground walked (2027-01-01, docs/CHAMBERS.md §3 nav): from the entrance to every floor of every chamber and back, by a body that the true colliders push and the layout's own floors
 * carry, along what `nav` tells it. Ladders are climbed from where one gets on to where one gets off, lifts ridden from stop to stop, drops fallen.
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { V3 } from '../src/core/geom';
import { CHAMBER } from '../src/data/chambers';
import { PROVING } from '../src/data/plans/proving';
import { BY, navPoint, nodeAt, nodesTo, reached, wayTo } from '../src/world/chambers/nav';
import type { LiftLayout } from '../src/world/chambers/types';
import { lay, placeOf, settle, walkTo, type Place } from './chambersKit';

let p: Place;
beforeAll(() => { p = placeOf(lay(PROVING)); });

const say = (v: V3): string => `(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`;

/** The lift whose car a place of the net is. */
const carAt = (n: number): LiftLayout | undefined => (p.nav.way[n]! >= 0 ? undefined : p.d.chambers!.list[p.nav.room[n]!]!.lifts.find((l) => l.deck === p.nav.on[n]));

/** Goes by the net from one of its places to another as the investigator would. What went wrong, or null. */
function go(from: number, to: number): string | null {
  const { nav, d } = p;
  const list = nodesTo(nav, from, to, { by: BY.all });
  if (!list) return `no way from ${say(navPoint(nav, from))} to ${say(navPoint(nav, to))}`;
  const at = navPoint(nav, from);
  for (let i = 1; i < list.length; i++) {
    const { n, by } = list[i]!;
    const next = navPoint(nav, n);
    const last = list[i - 1]!.n;
    if (by === BY.lift) {
      const [off, on] = [carAt(last), carAt(n)];
      const l = (off ?? on)!;
      d.chambers!.cars.set(l.id, on ? next.y : at.y);
      if (off && on) [at.x, at.y, at.z] = [next.x, next.y, next.z]; // (carried)
      else if (walkTo(p, at, next, false) > 0.3) return `the lift's car was not stepped ${on ? 'on to' : 'off'} at ${say(next)} from ${say(at)}`;
      continue;
    }
    if (by === BY.ladder) { // (one is on the rungs between its two ends, and no longer on a floor)
      if (Math.hypot(at.x - nav.x[last]!, at.z - nav.z[last]!) > 0.35) return `the ladder's end ${say(navPoint(nav, last))} was not come to: ${say(at)}`;
      [at.x, at.y, at.z] = [next.x, next.y, next.z];
      if (!settle(p, at) || Math.abs(at.y - next.y) > CHAMBER.step) return `got off a ladder at ${say(next)} and came to ${say(at)}`;
      continue;
    }
    const off = walkTo(p, at, next, by === BY.drop);
    if (off > 0.3) return `stopped at ${say(at)}, ${off.toFixed(2)} m short of ${say(next)}, ${i} of ${list.length}`;
    if (by === BY.drop) settle(p, at);
    if (Math.abs(at.y - next.y) > CHAMBER.step + 0.05) return `came to ${say(at)} where ${say(next)} was meant`;
  }
  return null;
}

/** For each floor of each chamber: the place on it farthest from the walls, and the two farthest apart. */
function goals(): { what: string; n: number }[] {
  const { nav, d } = p;
  const kinds = new Map<string, number[]>();
  for (let n = 0; n < nav.n; n++) {
    if (nav.way[n]! >= 0) continue;
    const key = `${d.rooms[nav.room[n]!]!.def.id}/${nav.on[n]}`;
    const list = kinds.get(key);
    if (list) list.push(n);
    else kinds.set(key, [n]);
  }
  return [...kinds].flatMap(([what, list]) => {
    const wide = list.reduce((a, b) => (nav.clear[b]! > nav.clear[a]! ? b : a));
    const far = (o: number): number => list.reduce((a, b) => (Math.hypot(nav.x[b]! - nav.x[o]!, nav.z[b]! - nav.z[o]!) > Math.hypot(nav.x[a]! - nav.x[o]!, nav.z[a]! - nav.z[o]!) ? b : a));
    const one = far(wide);
    return [...new Set([wide, one, far(one)])].map((n) => ({ what, n }));
  });
}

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
    for (const g of goals()) {
      if (!to[g.n] || !back[g.n]) {
        if (!/^rift\/-1|^tower\/-1/.test(g.what)) wrong.push(`${g.what}: ${say(navPoint(p.nav, g.n))} ${to[g.n] ? 'cannot be left' : 'cannot be come to'}`);
        continue;
      }
      const out = go(start, g.n);
      if (out) wrong.push(`to ${g.what}: ${out}`);
      const home = go(g.n, start);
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
