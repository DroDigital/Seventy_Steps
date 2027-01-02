/**
 * Random plans (2027-01-02, docs/CHAMBERS.md §5), each from its own seed, of chambers of every outline, breadth and turn, hung one on another at their walls, some of them a
 * storey up or down with a stair, a spiral, a ladder, a lift or a hatch between, with pits, pillars and piers in them. Nobody has looked at them first. Every one of them is either refused, with its
 * fault said in words, or it is as sound as the proving ground: nobody goes through its walls or is lost at its edges, and a body walks from the entrance to every floor of it and back.
 *
 * So a fault in the engine shows as a plan that the validator calls sound and a body cannot walk. Its seed is in the message: `randomPlan(seed)` draws the same one again, always.
 */

import { describe, expect, it } from 'vitest';
import { createRng } from '../src/core/rng';
import { BY, nodeAt, reached } from '../src/world/chambers/nav';
import { ceilingAt, floorsAt, roomAt } from '../src/world/chambers/surfaces';
import { foesOver, go, goals, lay, placeOf, pressWalls, say } from './chambersKit';
import { randomPlan } from './chambersRandom';

/** How many: enough for every day. After a change to the engine, more of them by hand: `CHAMBERS_FUZZ=2000 npx vitest run tests/chambersFuzz.test.ts` (ten minutes). */
const PLANS = Number(process.env.CHAMBERS_FUZZ ?? 160);

describe('random plans', () => {
  it('are refused with a fault, or hold whoever walks them', { timeout: 60_000 + 1000 * PLANS }, () => {
    const wrong: string[] = [];
    let [sound, chambers, pressed, walked] = [0, 0, 0, 0];
    const means = new Set<string>();
    for (let seed = 0; seed < PLANS; seed++) {
      const plan = randomPlan(seed);
      const d = lay(plan);
      const tell = (what: string): void => void wrong.push(`plan ${seed}: ${what}`);
      if (d.errors.length) {
        for (const e of d.errors) if (e.length < 12 || /NaN|undefined|Infinity/.test(e)) tell(`a fault that says nothing: ${e}`);
        continue;
      }
      sound++;
      chambers += d.rooms.length;
      for (const c of d.chambers!.list) {
        means.add(c.def.shape.kind);
        for (const k of c.decks) means.add(k.def.kind);
        for (const k of c.pits) means.add(k.def.kind);
      }
      const p = placeOf(d);
      const { through, pressed: n } = pressWalls(p, 1.1);
      pressed += n;
      through.slice(0, 2).forEach(tell);
      foesOver(p, 1.3).over.slice(0, 2).forEach(tell);
      const { nav } = p;
      const door = d.chambers!.ways.find((w) => !w.b)!;
      const start = nodeAt(nav, door.x, door.sill, door.z);
      const [to, back] = [reached(nav, [start], BY.all), reached(nav, [start], BY.all, { back: true })];
      const come = new Set<string>();
      for (const g of goals(p)) {
        if (!to[g.n] || !back[g.n]) continue; // (a corner behind a pier; that no floor is lost is the validator's to say, and below)
        come.add(g.what.split('/')[0]!);
        walked++;
        const fault = go(p, start, g.n) ?? go(p, g.n, start);
        if (fault) tell(`${g.what}: ${fault}`);
      }
      for (const r of d.rooms) if (!come.has(r.def.id)) tell(`${r.def.id} was not come to, and no fault says so`);
      for (let n0 = 0; n0 < nav.n; n0 += 7) { // what the layout says of a place where one stands
        if (nav.way[n0]! >= 0) continue;
        const [x, y, z] = [nav.x[n0]!, nav.y[n0]!, nav.z[n0]!];
        const room = roomAt(d, x, z, y + 0.9);
        if (room?.index !== nav.room[n0]) tell(`${say({ x, y, z })} is in ${d.rooms[nav.room[n0]!]!.def.id}, and roomAt says ${room?.def.id}`);
        if (ceilingAt(d, x, z, y + 0.2) < y + 1.78) tell(`${say({ x, y, z })} has its ceiling at ${ceilingAt(d, x, z, y + 0.2).toFixed(2)}`);
      }
    }
    console.log(`${PLANS} random plans: ${sound} sound, with ${chambers} chambers; ${pressed} times pressed against a wall, ${walked} floors walked to and back; ${[...means].sort().join(', ')}`);
    expect(wrong.slice(0, 20)).toEqual([]);
    expect(sound).toBeGreaterThan(PLANS / 3);
  });

  it('lie the same wherever they are laid, and every time', () => {
    for (let seed = 0; seed < 40; seed++) {
      const plan = randomPlan(seed);
      const [a, b] = [lay(plan), lay(plan, { x: 812, z: -377 }, 23)];
      expect(b.errors, `plan ${seed}`).toEqual(a.errors);
      const rng = createRng(seed);
      for (let k = 0; k < 60; k++) {
        const [x, z] = [a.rect.x0 + rng() * (a.rect.x1 - a.rect.x0), a.rect.z0 + rng() * (a.rect.z1 - a.rect.z0)];
        const [f, g] = [[...floorsAt(a, x, z)], [...floorsAt(b, x + 812, z - 377)]];
        expect(g.length, `plan ${seed} at ${x}, ${z}`).toBe(f.length);
        g.forEach((y, i) => expect(y - 23).toBeCloseTo(f[i]!, 4));
      }
    }
  });
});
