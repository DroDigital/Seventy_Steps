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
 * - **Heads.** A doorway drawn higher than the vault it opens into is lowered until its head, in its own form, is under both roofs (`headFor`). Not under the height of a door.
 *
 * None of this moves anything that was drawn. What cannot be mended so is left for validate.ts to say. Pure: no Three.js.
 */

import type { XZ } from '../../core/geom';
import { CHAMBER, type Deck, type HeadForm, type UV } from '../../data/chambers';
import { inside, linesOf, nearestOn, toFrame, toWorld, within, without, type Poly } from './outline';
import { floorsIn, inThroat, roofAt } from './surfaces';
import type { ChamberLayout, Mouth, WayLayout } from './types';
import { halfAt } from './ways';

const DEG = Math.PI / 180;
const HEAD = CHAMBER.body.h + 0.15; // metres over a tread in which a climber's head is
const STRIDE = 1.5; // the widest gap between a stair's end and a doorstep that is floored over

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

/** The wells that a chamber's stairs cut in a flat deck at height `y`. */
export const wellsIn = (c: ChamberLayout, y: number, thick: number): Poly[] =>
  treads(c, y - thick - HEAD, y + 0.01, (d) => c.base + Math.min(d.y0, d.y1) < y - CHAMBER.step);

/** The plan of the stairs that go down from a chamber's floor into a sunk part of it whose own floor is at `y`: it is sunk there as well, where they were drawn past its brink. */
export const biteInto = (c: ChamberLayout, y: number): Poly[] =>
  treads(c, y, c.floor - 0.01, (d) => Math.abs(c.base + Math.min(d.y0, d.y1) - y) <= CHAMBER.step && c.base + Math.max(d.y0, d.y1) <= c.floor + CHAMBER.step);

// Landings.

/** An end of a stair or a ladder: the line of it, and the way on from it. */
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
  for (const l of c.ladders) {
    const on = { x: Math.sin(l.yaw), z: Math.cos(l.yaw) };
    for (const [p, y, way] of [[l.foot, l.y0, -1], [l.head, l.y1, 1]] as const) {
      const m = { x: l.x + on.x * way * 0.3, z: l.z + on.z * way * 0.3 };
      if (floorsIn(c, p.x, p.z).some((f) => Math.abs(f - y) <= CHAMBER.step)) continue;
      add({ x: m.x - on.z * 0.5, z: m.z + on.x * 0.5 }, { x: m.x + on.z * 0.5, z: m.z - on.x * 0.5 }, { x: on.x * way, z: on.z * way }, y);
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

/** The landings a chamber wants: for each, its plan and its height. Its surfaces are all made. */
export function landings(c: ChamberLayout, ways: readonly WayLayout[]): Deck[] {
  const out: Deck[] = [];
  for (const e of endsOf(c)) {
    const level = (x: number, z: number): boolean =>
      floorsIn(c, x, z).some((f) => Math.abs(f - e.y) <= CHAMBER.step) || c.mouths.some((m) => ways[m.way]!.walked && Math.abs(ways[m.way]!.sill - e.y) <= CHAMBER.step && !inside(c.outline, x, z) && inThroat(ways[m.way]!, x, z));
    const joined = [0.2, 0.5, 0.8].filter((t) => {
      const p = mid(e.a, e.b, t);
      return level(p.x + e.on.x * 0.2, p.z + e.on.z * 0.2);
    }).length;
    // A doorstep: every doorway before it whose sill is not wholly floored already.
    const steps = c.mouths.filter((m) => {
      const w = ways[m.way]!;
      if (!w.walked || Math.abs(w.sill - e.y) > CHAMBER.step || gapTo(e, m) > STRIDE) return false;
      const at = [m.line[0]!, { x: m.x, z: m.z }, m.line[m.line.length - 1]!];
      const bare = [mid(at[0]!, at[1]!, 0.3), at[1]!, mid(at[2]!, at[1]!, 0.3)].some((p) => !floorsIn(c, p.x - m.out.x * 0.15, p.z - m.out.z * 0.15).some((f) => Math.abs(f - w.sill) <= CHAMBER.step));
      return bare;
    });
    let plan: Poly | null = null;
    if (steps.length) plan = hull([e.a, e.b, ...steps.flatMap((m) => m.line)]);
    else if (joined < 2) {
      const m = mid(e.a, e.b);
      for (let far = 0.3; far <= STRIDE && !plan; far += 0.1) {
        if (!level(m.x + e.on.x * far, m.z + e.on.z * far)) continue;
        const on = (p: XZ): XZ => ({ x: p.x + e.on.x * (far + 0.05), z: p.z + e.on.z * (far + 0.05) });
        plan = [e.a, e.b, on(e.b), on(e.a)];
      }
    }
    if (!plan) continue;
    const thick = CHAMBER.deck.thick;
    const flats = c.surfaces.filter((s) => !s.climb && !s.spiral && Math.abs(s.y0 - e.y) < 0.3).flatMap((s) => linesOf(s.region));
    // (the steps that go down from it are left open, and so are those that go up from it)
    const own = treads(c, e.y - thick - HEAD, e.y + HEAD, () => true, 0.01);
    for (const r of without(linesOf(within([plan], [c.outline])), [...flats, ...own])) {
      const points = r.outer.map((p): UV => toFrame(c.frame, p.x, p.z));
      if (area(points) < 0.04) continue;
      out.push({ kind: 'floor', at: [0, 0], shape: { kind: 'poly', points }, y: e.y - c.base, thick, ...(e.y - c.floor > CHAMBER.deck.solidUnder && { under: 'open' as const }) });
    }
  }
  return out;
}

const area = (p: readonly UV[]): number => Math.abs(p.reduce((n, q, i) => n + q[0] * p[(i + 1) % p.length]![1] - p[(i + 1) % p.length]![0] * q[1], 0)) / 2;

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
    const [x, z] = [m.x - m.out.x * 0.08 - m.out.z * side, m.z - m.out.z * 0.08 + m.out.x * side];
    most = Math.max(most, sill + risesTo(head, wide, high, Math.abs(side)) - roofAt(c, x, z));
  }
  return most;
}

/** The height a doorway has: what was drawn, or as much of it as goes under the roofs on both its sides; what was drawn, if that is less than a door. */
export function headFor(at: readonly (readonly [ChamberLayout, Mouth])[], sill: number, head: HeadForm, wide: number, drawn: number, least: number): number {
  const fits = (high: number): boolean => at.every(([c, m]) => headOver(c, m, sill, head, wide, high) <= 0.011);
  if (fits(drawn)) return drawn;
  for (let high = Math.floor((drawn - 0.01) * 20) / 20; high >= least - 1e-6; high -= 0.05) if (fits(high)) return Math.round(high * 100) / 100;
  return drawn;
}
