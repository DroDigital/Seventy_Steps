/**
 * A body that walks a laid dungeon of chambers, for the tests (2027-01-01): the investigator's breadth and height, moved in short steps, pushed out of the true colliders by the game's own
 * `resolveCapsule` and set down on the layout's own floors, as the game moves its bodies. It knows nothing of chambers or walls: where it can get to is what the colliders and the floors let it.
 */

import type { V3, XZ } from '../src/core/geom';
import { gathered, type DungeonPlan } from '../src/data/chamberRooms';
import { CHAMBER, type ChamberDef, type WayDef } from '../src/data/chambers';
import { BY, navOf, navPoint, nodesTo, type Nav } from '../src/world/chambers/nav';
import { inside, wayOut, type Poly } from '../src/world/chambers/outline';
import { solidsOf, worldOf, type Solids } from '../src/world/chambers/solids';
import { floorsAt, floorsIn, highest, inThroat } from '../src/world/chambers/surfaces';
import type { LiftLayout } from '../src/world/chambers/types';
import { resolveCapsule, type CollisionWorld } from '../src/world/colliders';
import { layoutDungeon, type DungeonLayout } from '../src/world/dungeonKit';

export const { r: R, h: H } = CHAMBER.body;
const PACE = 0.12; // metres a step: what a runner covers in a sixtieth of a second, and a little
const FALL = 0.3;

/** A small plan about what a test asks: its chambers, its ways, and nothing else. */
export const plan = (chambers: readonly ChamberDef[], ways: readonly WayDef[], more: Partial<DungeonPlan> = {}): DungeonPlan => ({ id: 'test', name: 'Test', region: 'arkham', chambers, ways, ...more });

/** A chamber in few words: a stone hall 4 m high, unless it says otherwise. */
export const room = (id: string, at: ChamberDef['at'], more: Partial<ChamberDef> = {}): ChamberDef => ({ id, kind: 'hall', at, shape: { kind: 'rect', wide: 8, long: 8 }, high: 4, skin: 'castle', ...more });

/** The entrance's hall, its doorway at the plan's 0, 0, its far wall at z -8.5. */
export const porch = (more: Partial<ChamberDef> = {}): ChamberDef => room('porch', [0, 0, -4.5], more);
export const OUT: WayDef = { a: 'porch', b: null, at: [0, 0] };

export const lay = (p: DungeonPlan, door: XZ = { x: 0, z: 0 }, base = 0): DungeonLayout => layoutDungeon(gathered(p), door, base);

export interface Place {
  d: DungeonLayout;
  solids: Solids;
  world: CollisionWorld;
  nav: Nav;
}

export function placeOf(d: DungeonLayout): Place {
  const solids = solidsOf(d);
  return { d, solids, world: worldOf(d, solids), nav: navOf(d, solids) };
}

/** The floor under feet at a height, or NaN where the plan has none: the solid. */
export const under = (d: DungeonLayout, p: V3): number => highest(floorsAt(d, p.x, p.z), p.y);

/** Whether a point of the plan is in some chamber or some passage that is walked. */
export const held = (d: DungeonLayout, x: number, z: number): boolean => d.chambers!.list.some((c) => inside(c.outline, x, z)) || d.chambers!.ways.some((w) => w.walked && w.kind !== 'hatch' && inThroat(w, x, z));

/** One step of a body by (dx, dz). False when it has gone where there is no floor at all. `over`: an edge is walked over, as the investigator does and no foe. */
export function step(p: Place, at: V3, dx: number, dz: number, over: boolean): boolean {
  at.x += dx;
  at.z += dz;
  resolveCapsule(p.world, at, R, H, over);
  const y = under(p.d, at);
  if (Number.isNaN(y)) return false;
  if (y > at.y + CHAMBER.step + 1e-3) return false; // (it stands under every floor there is: in the solid)
  at.y = at.y - y > CHAMBER.step ? Math.max(y, at.y - FALL) : y;
  return true;
}

/** Walks a body straight to a place; how near it came. `fall`: it may fall on its way, and goes on once it has landed. */
export function walkTo(p: Place, at: V3, to: XZ, over: boolean, near = 0.12): number {
  let off = Math.hypot(to.x - at.x, to.z - at.z);
  let stuck = 0;
  while (off > near && stuck < 14) {
    const by = Math.min(PACE, off) / off;
    if (!step(p, at, (to.x - at.x) * by, (to.z - at.z) * by, over)) return Infinity;
    const now = Math.hypot(to.x - at.x, to.z - at.z);
    stuck = now > off - PACE * 0.1 ? stuck + 1 : 0;
    off = now;
  }
  return off;
}

/** Lets a body fall to whatever is beneath it. */
export function settle(p: Place, at: V3): boolean {
  for (let k = 0; k < 400; k++) {
    const y = at.y;
    if (!step(p, at, 0, 0, true)) return false;
    if (Math.abs(at.y - y) < 1e-6) return true;
  }
  return false;
}

// Pressed against what should hold it.

/** Places all along an outline, `by` metres apart, each with the way out through the wall there. */
export function along(line: Poly, by: number): { x: number; z: number; out: XZ }[] {
  return line.flatMap((a, i) => {
    const b = line[(i + 1) % line.length]!;
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / by));
    const out = wayOut(line, i);
    return Array.from({ length: n }, (_, k) => ({ x: a.x + ((b.x - a.x) * (k + 0.5)) / n, z: a.z + ((b.z - a.z) * (k + 0.5)) / n, out }));
  });
}

/** Whether a body may be where it has come to: in the plan, or out by a doorway to the open air. */
const well = (d: DungeonLayout, at: V3): boolean => held(d, at.x, at.z) || d.chambers!.ways.some((w) => w.walked && !w.b && Math.hypot(at.x - w.x, at.z - w.z) < w.wide / 2 + 2);

/** A body set down about a place of a wall or an edge, as near it as there is room for one, its feet on a floor at `y`; null where there is none. */
export function body(p: Place, x: number, z: number, out: XZ, y: number): V3 | null {
  for (const back of [0.45, 0.6, 0.8]) {
    const at = { x: x - out.x * back, y, z: z - out.z * back };
    if (!held(p.d, at.x, at.z) || Math.abs(under(p.d, at) - y) > 0.02) continue;
    const was = { ...at };
    if (step(p, at, 0, 0, false) && Math.hypot(at.x - was.x, at.z - was.z) < 0.25 && Math.abs(at.y - y) < CHAMBER.step) return at;
  }
  return null;
}

export const say = (v: V3): string => `(${v.x.toFixed(2)}, ${v.y.toFixed(2)}, ${v.z.toFixed(2)})`;

/** Presses a body against every wall of every chamber, every `by` metres at every height one can stand there: straight on, and aslant to both sides. What went through, and how many were pressed. */
export function pressWalls(p: Place, by: number): { through: string[]; pressed: number } {
  const through: string[] = [];
  let pressed = 0;
  for (const c of p.d.chambers!.list) {
    for (const s of along(c.outline, by)) {
      for (const y of [...floorsIn(c, s.x - s.out.x * 0.5, s.z - s.out.z * 0.5)]) {
        if (c.pits.some((q) => q.def.kind === 'chasm' && y <= q.floor + 0.1)) continue; // (nobody lives to stand at the bottom of one)
        for (const turn of [0, 0.9, -0.9]) {
          const at = body(p, s.x, s.z, s.out, y);
          if (!at) continue;
          pressed++;
          const [dx, dz] = [s.out.x * Math.cos(turn) - s.out.z * Math.sin(turn), s.out.z * Math.cos(turn) + s.out.x * Math.sin(turn)];
          for (let k = 0; k < 22; k++) {
            const ok = step(p, at, dx * 0.1, dz * 0.1, false);
            if (ok && well(p.d, at)) continue;
            if (!ok && well(p.d, at) && !held(p.d, at.x, at.z)) break; // (out by a doorway to the open air)
            through.push(`${c.def.id} at ${say({ x: s.x, y, z: s.z })} turned ${turn}: came to ${say(at)}`);
            break;
          }
        }
      }
    }
  }
  return { through, pressed };
}

/** What was pressed over an edge, and where it came to. */
export interface Pressed {
  what: string;
  is: 'rail' | 'open';
  from: V3;
  at: V3;
  ok: boolean; // false where it came into the solid
}

/** Presses a body over every edge of every deck and pit that has a rail or falls away, every `by` metres of it, from the floor's side. */
export function pressEdges(p: Place, by: number, over: boolean): Pressed[] {
  const out: Pressed[] = [];
  for (const c of p.d.chambers!.list) {
    const edges = [
      ...c.decks.flatMap((d) => d.edges.map((e) => ({ e, what: `${c.def.id}, decks[${d.index}] (${d.def.kind})` }))),
      ...c.pits.flatMap((q) => q.edges.map((e) => ({ e, what: `${c.def.id}, pits[${q.index}] (${q.def.kind})` }))),
    ];
    for (const { e, what } of edges) {
      if (e.is !== 'rail' && e.is !== 'open') continue;
      const long = Math.hypot(e.b.x - e.a.x, e.b.z - e.a.z);
      if (long < 0.3) continue;
      const way = { x: (e.b.z - e.a.z) / long, z: (e.a.x - e.b.x) / long };
      for (let s = Math.min(0.4, long / 2); s < long; s += by) {
        const y = e.ya + ((e.yb - e.ya) * s) / long;
        const [x, z] = [e.a.x + ((e.b.x - e.a.x) * s) / long, e.a.z + ((e.b.z - e.a.z) * s) / long];
        const floor = under(p.d, { x: x - way.x * 0.5, y: y + 0.1, z: z - way.z * 0.5 });
        if (!(Math.abs(floor - y) <= CHAMBER.step)) continue;
        const at = body(p, x, z, way, floor);
        if (!at) continue;
        const from = { ...at };
        let ok = true;
        for (let k = 0; k < 14 && ok; k++) ok = step(p, at, way.x * 0.1, way.z * 0.1, over);
        out.push({ what: `${what} at ${say({ x, y, z })}`, is: e.is, from, at, ok });
      }
    }
  }
  return out;
}

/** What is wrong with how a foe was held at the edges: nothing, if the list is empty. */
export const foesOver = (p: Place, by: number): { over: string[]; pressed: number } => {
  const all = pressEdges(p, by, false);
  return { over: all.filter((e) => !e.ok || e.at.y < e.from.y - 1.2).map((e) => `${e.what}, ${e.is}: from ${say(e.from)} came to ${say(e.at)}`), pressed: all.length };
};

// Walked by what the net says.

/** The lift whose car a place of the net is. */
const carAt = (p: Place, n: number): LiftLayout | undefined => (p.nav.way[n]! >= 0 ? undefined : p.d.chambers!.list[p.nav.room[n]!]!.lifts.find((l) => l.deck === p.nav.on[n]));

/** Goes by the net from one of its places to another as the investigator would: walks, climbs, rides and drops. What went wrong, or null. */
export function go(p: Place, from: number, to: number): string | null {
  const { nav, d } = p;
  const list = nodesTo(nav, from, to, { by: BY.all });
  if (!list) return `no way from ${say(navPoint(nav, from))} to ${say(navPoint(nav, to))}`;
  const at = navPoint(nav, from);
  for (let i = 1; i < list.length; i++) {
    const { n, by } = list[i]!;
    const next = navPoint(nav, n);
    const last = list[i - 1]!.n;
    if (by === BY.lift) {
      const [off, on] = [carAt(p, last), carAt(p, n)];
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

/** For each floor of each chamber (its own, each deck): the place on it farthest from the walls, and the two farthest apart. */
export function goals(p: Place): { what: string; n: number }[] {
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
    const off = (a: number, b: number): number => Math.hypot(nav.x[a]! - nav.x[b]!, nav.z[a]! - nav.z[b]!);
    const far = (o: number): number => list.reduce((a, b) => (off(b, o) > off(a, o) ? b : a));
    const one = far(wide);
    return [...new Set([wide, one, far(one)])].map((n) => ({ what, n }));
  });
}
