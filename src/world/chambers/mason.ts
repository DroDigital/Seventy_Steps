/**
 * What a mason does without being told (2027-01-01, docs/CHAMBERS.md §3). Whoever draws a plan says where a stair goes up and where a doorway is; nobody writes that the floor it comes up through has
 * to have a well in it, or that there must be something to stand on between its last step and the door. The first twenty-five plans drawn for the game all left such things out, each in the
 * same three ways, so they are done here for everyone, before anything asks whether the plan is sound:
 *
 * - **Stairwells.** A flat deck is cut wherever a stair of its chamber passes through it, or so near beneath it that a climber's head would meet it (`wellsIn`); its rail then goes round the
 *   well by itself. A stair that *starts* from the deck cuts nothing.
 * - **Landings.** Where a stair or a ladder ends at no floor, and a doorway's sill or another deck lies level with its end and within a long stride of it, the gap is floored: the smallest
 *   plain shape that holds the stair's end and the whole doorstep, less the steps themselves (`landings`). A winding stair that starts in the middle of a doorway gets the half of a doorstep
 *   that its first tread leaves out.
 * - **Doorsteps.** The same before a doorway that a stair passes by, or a deck stops a little short of (`landings` again, from the door's side).
 * - **Heads.** A doorway drawn a hand higher than the vault it opens into is lowered until its head, in its own form, is under both roofs (`headFor`), not under the height of a door. One that stands
 *   well over a low roof is a dormer: the roof is cut up about it, as far in as the roof takes to come over its head (`lunetteOf`).
 * - **Ladders.** One gets off a ladder wherever there is something to get off on to: beyond its head, to either side, or behind one's back over the edge of the hole it came up through
 *   (`standsBy`); and one drawn a hand outside the wall it leans on is moved in to it.
 *
 * None of this moves anything that was drawn. What cannot be mended so is left for validate.ts to say. Pure: no Three.js.
 */

import type { XZ } from '../../core/geom';
import { CHAMBER, type Deck, type HeadForm, type UV } from '../../data/chambers';
import { areaOf, inset, inside, linesOf, nearestOn, toFrame, toWorld, within, without, wound, type Poly } from './outline';
import { floorsIn, inThroat, roofAt } from './surfaces';
import type { ChamberLayout, LadderLayout, Lunette, Mouth, WayLayout } from './types';
import { halfAt } from './ways';

const DEG = Math.PI / 180;
const HEAD = CHAMBER.body.h + 0.15; // metres over a tread in which a climber's head is
const STRIDE = 1.8; // the widest gap between a stair's end and a deck, or a doorway and the stair it opens by, that is floored over...
const REACH = 3.2; // ...and between a stair's end and the doorway it leads to

type Flight = Extract<Deck, { kind: 'flight' }>;
type Spiral = Extract<Deck, { kind: 'spiral' }>;

/** A spiral's sector between two shares of its climb. */
function sector(c: ChamberLayout, d: Spiral, t0: number, t1: number, grow = 0): Poly {
  const o = toWorld(c.frame, d.at[0], d.at[1]);
  const turned = Math.atan2(c.frame.sin, c.frame.cos);
  const [a0, a1] = [turned + (d.from + d.sweep * t0) * DEG, turned + (d.from + d.sweep * t1) * DEG];
  const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / (7.5 * DEG)));
  const arc = (r: number): XZ[] => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return { x: o.x + r * Math.sin(a), z: o.z - r * Math.cos(a) };
  });
  const inner = d.r0 < 0.7 ? [o] : arc(d.r0 - grow).reverse();
  return [...arc(d.r1 + grow), ...inner];
}

/** A flight's strip between two shares of its length. */
function strip(c: ChamberLayout, d: Flight, t0: number, t1: number, grow = 0): Poly {
  const [p, q] = [toWorld(c.frame, d.from[0], d.from[1]), toWorld(c.frame, d.to[0], d.to[1])];
  const [dx, dz] = [q.x - p.x, q.z - p.z];
  const long = Math.hypot(dx, dz) || 1;
  const w = d.wide / 2 + grow;
  const at = (t: number, side: number): XZ => ({ x: p.x + dx * t + (dz / long) * w * side, z: p.z + dz * t - (dx / long) * w * side });
  return [at(t0, 1), at(t1, 1), at(t1, -1), at(t0, -1)];
}

/** The plan of whatever treads of a chamber's stairs lie between two heights. */
function treads(c: ChamberLayout, lo: number, hi: number, of: (d: Flight | Spiral) => boolean, grow = 0): Poly[] {
  const out: Poly[] = [];
  for (const d of c.def.decks ?? []) {
    if ((d.kind !== 'flight' && d.kind !== 'spiral') || !of(d) || Math.abs(d.y1 - d.y0) < 1e-6) continue;
    const share = (y: number): number => Math.min(1, Math.max(0, (y - c.base - d.y0) / (d.y1 - d.y0)));
    const [t0, t1] = [share(lo), share(hi)].sort((a, b) => a - b) as [number, number];
    if (t1 - t0 < 1e-4) continue;
    out.push(d.kind === 'flight' ? strip(c, d, t0, t1, grow) : sector(c, d, t0, t1, grow));
  }
  return out;
}

/** The wells that a chamber's stairs cut in a flat deck at height `y`. One that goes on up through the deck takes the place of it until it is a step above. */
export const wellsIn = (c: ChamberLayout, y: number, thick: number): Poly[] => {
  const from = (d: Flight | Spiral): boolean => c.base + Math.min(d.y0, d.y1) < y - CHAMBER.step;
  const through = (d: Flight | Spiral): boolean => from(d) && c.base + Math.max(d.y0, d.y1) > y + CHAMBER.step;
  return [...treads(c, y - thick - HEAD, y + 0.01, from), ...treads(c, y, y + CHAMBER.step, through)];
};

/** The plan of the stairs that go down from a chamber's floor into a sunk part of it whose own floor is at `y`: it is sunk there as well, where they were drawn past its brink. */
export const biteInto = (c: ChamberLayout, y: number): Poly[] =>
  treads(c, y, c.floor - 0.01, (d) => Math.abs(c.base + Math.min(d.y0, d.y1) - y) <= CHAMBER.step && c.base + Math.max(d.y0, d.y1) <= c.floor + CHAMBER.step);

// Landings.

/** An end of a stair: the line of it, and the way on from it. */
interface End {
  a: XZ;
  b: XZ;
  on: XZ;
  y: number;
}

function endsOf(c: ChamberLayout): End[] {
  const out: End[] = [];
  const add = (a: XZ, b: XZ, on: XZ, y: number): void => {
    out.push({ a, b, on, y });
  };
  for (const d of c.def.decks ?? []) {
    if (d.kind === 'flight') {
      const [p, q] = [toWorld(c.frame, d.from[0], d.from[1]), toWorld(c.frame, d.to[0], d.to[1])];
      const long = Math.hypot(q.x - p.x, q.z - p.z);
      if (long < 1e-3) continue;
      const on = { x: (q.x - p.x) / long, z: (q.z - p.z) / long };
      const [r0, r1, l1, l0] = strip(c, d, 0, 1) as [XZ, XZ, XZ, XZ];
      add(r0, l0, { x: -on.x, z: -on.z }, c.base + d.y0);
      add(r1, l1, on, c.base + d.y1);
    } else if (d.kind === 'spiral') {
      const o = toWorld(c.frame, d.at[0], d.at[1]);
      const turned = Math.atan2(c.frame.sin, c.frame.cos);
      const by = Math.sign(d.sweep);
      for (const [t, y] of [[0, d.y0], [1, d.y1]] as const) {
        const a = turned + (d.from + d.sweep * t) * DEG;
        const at = (r: number): XZ => ({ x: o.x + r * Math.sin(a), z: o.z - r * Math.cos(a) });
        const way = t === 0 ? -by : by;
        add(at(d.r0), at(d.r1), { x: way * Math.cos(a), z: way * Math.sin(a) }, c.base + y);
      }
    }
  }
  return out;
}

/** The smallest outline that bulges nowhere inward and holds all the places given. */
function hull(points: readonly XZ[]): Poly {
  const p = [...points].sort((a, b) => a.x - b.x || a.z - b.z);
  const half = (q: readonly XZ[]): XZ[] => {
    const out: XZ[] = [];
    for (const r of q) {
      while (out.length > 1) {
        const [a, b] = [out[out.length - 2]!, out[out.length - 1]!];
        if ((b.x - a.x) * (r.z - a.z) - (b.z - a.z) * (r.x - a.x) > 1e-9) break;
        out.pop();
      }
      out.push(r);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}

const mid = (a: XZ, b: XZ, t = 0.5): XZ => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });

/** Metres between an end's line and a doorway's. */
function gapTo(e: End, m: Mouth): number {
  let least = Infinity;
  for (let i = 0; i <= 4; i++) {
    const p = mid(e.a, e.b, i / 4);
    for (let k = 0; k + 1 < m.line.length; k++) least = Math.min(least, nearestOn([m.line[k]!, m.line[k + 1]!], p.x, p.z).d);
  }
  return least;
}

/** The landings and doorsteps a chamber wants: for each, its plan and its height. Its surfaces are all made. */
export function landings(c: ChamberLayout, ways: readonly WayLayout[]): Deck[] {
  const wanted: { plan: Poly; y: number }[] = [];
  const near = (x: number, z: number, y: number): boolean => floorsIn(c, x, z).some((f) => Math.abs(f - y) <= CHAMBER.step);
  for (const e of endsOf(c)) {
    const level = (x: number, z: number): boolean => near(x, z, e.y) || c.mouths.some((m) => ways[m.way]!.walked && Math.abs(ways[m.way]!.sill - e.y) <= CHAMBER.step && !inside(c.outline, x, z) && inThroat(ways[m.way]!, x, z));
    const joined = [0.2, 0.5, 0.8].filter((t) => {
      const p = mid(e.a, e.b, t);
      return level(p.x + e.on.x * 0.03, p.z + e.on.z * 0.03);
    }).length;
    const m = mid(e.a, e.b);
    const strip = (far: number): Poly => [e.a, e.b, { x: e.b.x + e.on.x * far, z: e.b.z + e.on.z * far }, { x: e.a.x + e.on.x * far, z: e.a.z + e.on.z * far }];
    // A doorway before it whose sill is not wholly floored already: the whole of the doorstep.
    const doors = c.mouths.filter((k) => ways[k.way]!.walked && Math.abs(ways[k.way]!.sill - e.y) <= CHAMBER.step && gapTo(e, k) <= REACH);
    const steps = doors.filter((k) => {
      const before = (k.x - m.x) * e.on.x + (k.z - m.z) * e.on.z > -0.1; // (one behind it, or beside its flight, has its own step)
      const at = [k.line[0]!, { x: k.x, z: k.z }, k.line[k.line.length - 1]!];
      return before && [mid(at[0]!, at[1]!, 0.3), at[1]!, mid(at[2]!, at[1]!, 0.3)].some((p) => !near(p.x - k.out.x * 0.15, p.z - k.out.z * 0.15, e.y));
    });
    if (steps.length) wanted.push({ plan: hull([e.a, e.b, ...steps.flatMap((k) => k.line)]), y: e.y });
    if (joined >= 2) continue;
    let far = 0.05;
    while (far <= STRIDE && !level(m.x + e.on.x * far, m.z + e.on.z * far)) far += 0.05;
    if (far <= STRIDE) wanted.push({ plan: strip(far + 0.05), y: e.y });
    else if (doors.length && !steps.length) { // a doorway beside its last steps, and nothing beyond them but the wall: the stair's head is floored to that
      far = 0.3;
      while (far <= STRIDE && inside(c.outline, m.x + e.on.x * far, m.z + e.on.z * far)) far += 0.1;
      if (far <= STRIDE) wanted.push({ plan: strip(far + 0.1), y: e.y });
    }
  }
  for (const k of c.mouths) {
    const w = ways[k.way]!;
    if (!w.walked || (w.kind === 'drop' && w.b?.chamber === c)) continue;
    const across = [k.line[0]!, { x: k.x, z: k.z }, k.line[k.line.length - 1]!];
    const at = [mid(across[0]!, across[1]!, 0.3), across[1]!, mid(across[2]!, across[1]!, 0.3)];
    const reach = at.map((p) => {
      for (let far = 0.1; far <= STRIDE; far += 0.1) if (near(p.x - k.out.x * far, p.z - k.out.z * far, w.sill)) return far;
      return Infinity;
    });
    const far = Math.max(...reach.filter((r) => r < Infinity), 0);
    if (far <= 0.11) continue;
    wanted.push({ plan: wound([...k.line, ...[...k.line].reverse().map((p) => ({ x: p.x - k.out.x * (far + 0.05), z: p.z - k.out.z * (far + 0.05) }))]), y: w.sill });
  }
  const out: Deck[] = [];
  const { thick } = CHAMBER.deck;
  for (const y of new Set(wanted.map((w) => w.y))) {
    const plans = linesOf(without(wanted.filter((w) => w.y === y).map((w) => wound(w.plan)), []));
    const flats = c.surfaces.filter((s) => !s.climb && !s.spiral && Math.abs(s.y0 - y) < 0.3).flatMap((s) => linesOf(s.region));
    // (the steps that go down from it are left open, and so are those that go up from it)
    const own = treads(c, y - thick - HEAD, y + HEAD, () => true, 0.01);
    for (const r of without(linesOf(within(plans, [c.outline])), [...flats, ...own])) {
      if (areaOf(r.outer) < 0.04 || !inset(r.outer, -0.04).length) continue;
      const points = r.outer.map((p): UV => toFrame(c.frame, p.x, p.z));
      out.push({ kind: 'floor', at: [0, 0], shape: { kind: 'poly', points }, y: y - c.base, thick, ...(y - c.floor > CHAMBER.deck.solidUnder && { under: 'open' as const }) });
    }
  }
  return out;
}

// Ladders.

/** Where one stands who gets on to a ladder or off it: among the places about it, the first that has a floor at its end's height with room for a body. `others`: another chamber's floors, over a hatch. */
export function standsBy(l: LadderLayout, head: boolean, floors: (x: number, z: number) => readonly number[]): XZ {
  const on = { x: Math.sin(l.yaw), z: Math.cos(l.yaw) };
  const side = { x: -on.z, z: on.x };
  const y = head ? l.y1 : l.y0;
  const { off } = CHAMBER.ladder;
  const level = (x: number, z: number): boolean => floors(x, z).some((f) => Math.abs(f - y) <= CHAMBER.step);
  const way = head ? 1 : -1;
  const tries: [ahead: number, aside: number][] = [];
  for (const far of [off, 0.55, 0.9, 1.1]) tries.push([far * way, 0]);
  for (const far of [off, 0.9, 1.1, 1.3, 1.5]) tries.push([0, far], [0, -far]);
  for (const far of head ? [off, 0.9, 1.1, 1.3, 1.45] : [off, 0.9]) tries.push([-far * way, 0]);
  for (const room of [0.3, 0.12]) { // (first a place with a floor all about it)
    for (const [a, s] of tries) {
      const p = { x: l.x + on.x * a + side.x * s, z: l.z + on.z * a + side.z * s };
      if (level(p.x, p.z) && [[room, 0], [-room, 0], [0, room], [0, -room]].every(([x, z]) => level(p.x + x!, p.z + z!))) return p;
    }
  }
  return head ? l.head : l.foot;
}

// Heads.

/** How high an opening is `side` metres from its middle. */
function risesTo(head: HeadForm, wide: number, high: number, side: number): number {
  let up = high;
  while (up > 0 && halfAt(head, wide, high, up) < side - 1e-3) up -= 0.05;
  return up;
}

/** Metres by which a doorway's head stands over the roof of a chamber it opens in; 0 or less where it is under it. An open chamber's wall is raised about it, if need be. */
export function headOver(c: ChamberLayout, m: Mouth, sill: number, head: HeadForm, wide: number, high: number): number {
  if (c.open) return 0;
  let most = -Infinity;
  for (const s of [-0.97, -0.75, -0.4, 0, 0.4, 0.75, 0.97]) {
    const side = (s * wide) / 2;
    let [x, z] = [m.x - m.out.x * 0.08 - m.out.z * side, m.z - m.out.z * 0.08 + m.out.x * side];
    for (let k = 0; k < 40 && !inside(c.outline, x, z); k++) [x, z] = [x - m.out.x * 0.08, z - m.out.z * 0.08]; // (a round wall, or a star's arm, stands farther in at the sides)
    most = Math.max(most, sill + risesTo(head, wide, high, Math.abs(side)) - roofAt(c, x, z));
  }
  return most;
}

const DORMER = 4; // metres into a chamber that a doorway's head is carried on at the most
const LOWER = 0.4; // metres that a doorway is lowered before its roof is cut up about it

/**
 * The height a doorway has: what was drawn, if it goes under the roofs on both its sides; else a hand or two less; else what was drawn again, where both roofs can be cut up about it; else as much of it as
 * goes under them; and what was drawn, if that is less than a door, for the validator to say.
 */
export function headFor(at: readonly (readonly [ChamberLayout, Mouth])[], sill: number, head: HeadForm, wide: number, drawn: number, least: number): number {
  const fits = (high: number): boolean => at.every(([c, m]) => headOver(c, m, sill, head, wide, high) <= 0.011);
  if (fits(drawn)) return drawn;
  for (let high = Math.floor((drawn - 0.01) * 20) / 20; high >= Math.max(least, drawn - LOWER) - 1e-6; high -= 0.05) if (fits(high)) return Math.round(high * 100) / 100;
  for (let high = drawn; high >= Math.max(least, drawn - LOWER) - 1e-6; high -= 0.05) {
    if (at.every(([c, m]) => headOver(c, m, sill, head, wide, high) <= 0.011 || lunetteOf(c, m, -1, sill, head, wide, high))) return Math.round(high * 100) / 100;
  }
  for (let high = Math.floor((drawn - 0.01) * 20) / 20; high >= least - 1e-6; high -= 0.05) if (fits(high)) return Math.round(high * 100) / 100;
  return drawn;
}

/** How a chamber's roof is cut up about a doorway's head that stands over it at the wall; null where the roof does not come over the head within a room's corner, or nothing wants cutting. */
export function lunetteOf(c: ChamberLayout, m: Mouth, way: number, sill: number, head: HeadForm, wide: number, high: number): Lunette | null {
  if (headOver(c, m, sill, head, wide, high) <= 0.011) return null;
  const right = { x: -m.out.z, z: m.out.x };
  const inward = (p: XZ): number => (m.x - p.x) * m.out.x + (m.z - p.z) * m.out.z; // how far in from the doorway's middle the wall's line stands at its sides
  for (let deep = Math.max(0, ...m.line.map(inward)) + 0.3; deep <= DORMER; deep += 0.1) {
    const at = { ...m, x: m.x - m.out.x * deep, z: m.z - m.out.z * deep };
    if (!inside(c.outline, at.x, at.z)) return null;
    if (headOver(c, at, sill, head, wide, high) > 0.011) continue;
    const back = (side: number): XZ => ({ x: at.x + (right.x * side * wide) / 2, z: at.z + (right.z * side * wide) / 2 });
    return { way, deep, plan: wound([...m.line, back(1), back(-1)]) };
  }
  return null;
}

/** The roof of a chamber with its lunettes cut in it. */
export function withLunettes(c: ChamberLayout, ways: readonly WayLayout[]): ChamberLayout['roof'] {
  const bare = c.roof;
  const cuts = c.lunettes;
  return (u, v) => {
    const y = bare(u, v);
    const p = toWorld(c.frame, u, v);
    for (const k of cuts) {
      if (!inside(k.plan, p.x, p.z)) continue;
      const w = ways[k.way]!;
      const side = Math.abs((p.x - w.x) * -w.out.z + (p.z - w.z) * w.out.x);
      return Math.max(y, w.sill - c.floor + risesTo(w.head, w.wide, w.high, side));
    }
    return y;
  };
}
