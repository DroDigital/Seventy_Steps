/**
 * The floors that stand in a chamber (2026-12-31, docs/CHAMBERS.md §2 `Deck` and `Pit`): each made a `Surface` with its plan in the world, cut to the walls, and its edge told stretch by
 * stretch: here it meets the wall, here a stair comes up to it, here it wants its rail, here it falls away.
 *
 * **A gallery in an apse** is what lies between the walls' line and the same line drawn inside them, by a true inset: the many short sides of the round grow shorter
 * toward the middle and vanish where the gallery is deeper than they are long, instead of crossing one another. A `gap` is cut square to the wall at its two ends, so that a
 * gallery along both sides of a nave ends flat against the end wall and not on a slant from the middle of the room.
 *
 * **Where an edge joins.** Nobody writes down where a stair meets a deck. A place just outside the edge is asked what floors are there: one within a step, and the edge is
 * open to be walked over, so its rail stops there; none, and it is a brink, a hand's breadth from the wall, and it is the wall's. Asked every fifth of a metre and
 * between two different answers halved until it is known to a centimetre: so a stair of any breadth, coming up at any angle to an edge of any shape, finds its own gap in the rail.
 *
 * **The foot of an open stair** has no room under it for a body: it is closed beneath as far as the air there is lower than a child stands (`closed`), and is a slab from there on. Pure.
 */

import type { XZ } from '../../core/geom';
import { CHAMBER, type Deck, type Edge, type UV } from '../../data/chambers';
import { areaOf, around, boxOf, frameIn, inBox, inset, inside, insideRegion, linesOf, nearestOn, outlineOf, toWorld, wayOut, within, without, type Poly, type Region } from './outline';
import { wellsIn } from './mason';
import { floorsIn, inThroat, roofAt } from './surfaces';
import type { ChamberLayout, DeckEdge, LadderLayout, LiftLayout, Surface, WayLayout } from './types';

const DEG = Math.PI / 180;
const SHORT = 3; // metres by which a ladder may be drawn short of the hatch over it
const CRAWL = 1.2; // metres of air under a stair, with less than which it is closed beneath

export const boxAbout = (r: readonly Region[]): Surface['box'] => boxOf(r.flatMap((q) => q.outer));

/** A place well inside a floor: its middle if that is in it, else the one farthest from its edges among some. */
export function placeIn(r: Region): XZ {
  const b = boxOf(r.outer);
  const off = (x: number, z: number): number => (insideRegion(r, x, z) ? Math.min(nearestOn(r.outer, x, z).d, ...r.holes.map((h) => nearestOn(h, x, z).d)) : -1);
  let best = { x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 };
  let far = off(best.x, best.z);
  if (far > 0.4 * Math.min(b.x1 - b.x0, b.z1 - b.z0)) return best;
  for (let i = 1; i < 12; i++) {
    for (let j = 1; j < 12; j++) {
      const p = { x: b.x0 + ((b.x1 - b.x0) * i) / 12, z: b.z0 + ((b.z1 - b.z0) * j) / 12 };
      const d = off(p.x, p.z);
      if (d > far + 1e-9) [best, far] = [p, d];
    }
  }
  return best;
}

/** The highest floor of a chamber, as far as it is made, not above `y` at a place; its own floor where there is none. */
function standsOn(c: ChamberLayout, p: XZ, y: number): number {
  let best = -Infinity;
  for (const f of floorsIn(c, p.x, p.z)) if (f <= y + 1e-6 && f > best) best = f;
  return best > -Infinity ? best : c.floor;
}

/** The place of the wall in the direction `degrees` clockwise from the chamber's axis as seen from its middle, or nearest to a place given. */
function onWall(c: ChamberLayout, at: number | UV): { edge: number; s: number } {
  const p = typeof at === 'number' ? toWorld(c.frame, ...around([0, 0], 200, at)) : toWorld(c.frame, at[0], at[1]);
  if (typeof at !== 'number') return nearestOn(c.outline, p.x, p.z);
  const o = toWorld(c.frame, 0, 0);
  let best = { edge: 0, s: 0, t: Infinity };
  for (let i = 0; i < c.outline.length; i++) {
    const [a, b] = [c.outline[i]!, c.outline[(i + 1) % c.outline.length]!];
    const [ex, ez, dx, dz] = [b.x - a.x, b.z - a.z, p.x - o.x, p.z - o.z];
    const k = dx * ez - dz * ex;
    if (Math.abs(k) < 1e-9) continue;
    const t = ((a.x - o.x) * ez - (a.z - o.z) * ex) / k;
    const s = ((a.x - o.x) * dz - (a.z - o.z) * dx) / k;
    if (t > 0 && s >= 0 && s <= 1 && t < best.t) best = { edge: i, s: s * Math.hypot(ex, ez), t };
  }
  return best;
}

/** What a gap takes out of a gallery: the ground before a stretch of wall, square to it, as deep as the gallery is. */
function before(c: ChamberLayout, from: { edge: number; s: number }, to: { edge: number; s: number }, deep: number): Poly[] {
  const out: Poly[] = [];
  const n = c.outline.length;
  let i = from.edge;
  for (let guard = 0; guard <= n; guard++) {
    const [a, b] = [c.outline[i]!, c.outline[(i + 1) % n]!];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    const last = i === to.edge && (guard > 0 || to.s >= from.s);
    const [s0, s1] = [guard === 0 ? from.s : 0, last ? to.s : l];
    if (s1 - s0 > 1e-4) {
      const w = wayOut(c.outline, i);
      const at = (s: number, d: number): XZ => ({ x: a.x + ((b.x - a.x) * s) / l - w.x * d, z: a.z + ((b.z - a.z) * s) / l - w.z * d });
      out.push([at(s0, -0.02), at(s1, -0.02), at(s1, deep + 0.02), at(s0, deep + 0.02)]);
    }
    if (last) break;
    i = (i + 1) % n;
  }
  return out;
}

type FloorDeck = Extract<Deck, { kind: 'floor' }>;
type RingDeck = Extract<Deck, { kind: 'ring' }>;
type FlightDeck = Extract<Deck, { kind: 'flight' }>;
type SpiralDeck = Extract<Deck, { kind: 'spiral' }>;

/** The wells the chamber's lifts cut through a deck at height `y`. */
const wells = (c: ChamberLayout, y: number): Poly[] => c.lifts.filter((l) => y >= Math.min(...l.stops) - 1e-6 && y <= Math.max(...l.stops) + 1e-6).map((l) => l.floor);

function flat(c: ChamberLayout, index: number, kind: 'deck' | 'ring', region: Region[], y: number, thick: number, under: 'solid' | 'open' | undefined): Surface | null {
  if (!region.length) return null;
  const foot = standsOn(c, placeIn(region[0]!), y - 0.01);
  const solid = under ? under === 'solid' : y - foot <= CHAMBER.deck.solidUnder;
  return { kind, room: c.index, of: index, region, box: boxAbout(region), y0: y, y1: y, thick, ...(solid && { solid: foot }) };
}

function floorDeck(c: ChamberLayout, d: FloorDeck, index: number): Surface | null {
  const f = frameIn(c.frame, d.at, d.turn);
  const y = c.base + d.y;
  const holes = (d.holes ?? []).map((h) => outlineOf(h.shape, frameIn(f, h.at ?? [0, 0], h.turn)));
  const thick = d.thick ?? CHAMBER.deck.thick;
  const region = without(linesOf(within([outlineOf(d.shape, f)], [c.outline])), [...holes, ...wells(c, y), ...wellsIn(c, y, thick)]);
  return flat(c, index, 'deck', region, y, thick, d.under);
}

function ringDeck(c: ChamberLayout, d: RingDeck, index: number): Surface | null {
  const y = c.base + d.y;
  const eye = inset(c.outline, -d.inner).map((r) => r.outer);
  const gaps = (d.gap ?? []).flatMap(([from, to]) => before(c, onWall(c, from), onWall(c, to), d.inner));
  const thick = d.thick ?? CHAMBER.deck.thick;
  return flat(c, index, 'ring', without([c.outline], [...eye, ...gaps, ...wells(c, y), ...wellsIn(c, y, thick)]), y, thick, 'open');
}

/** How far from its foot an open stair is closed beneath: `clear(t)` is the air under it at `t`. */
function closedTo(long: number, step: number, clear: (t: number) => number): number {
  for (let t = 0; t < long; t += step) if (clear(t) > CRAWL) return t || -1; // (-1: nowhere; its foot is a landing's edge in the air)
  return long;
}

function flightDeck(c: ChamberLayout, d: FlightDeck, index: number): Surface | null {
  const [p, q] = [toWorld(c.frame, d.from[0], d.from[1]), toWorld(c.frame, d.to[0], d.to[1])];
  const long = Math.hypot(q.x - p.x, q.z - p.z);
  if (long < 1e-3) return null;
  const [dx, dz, w] = [(q.x - p.x) / long, (q.z - p.z) / long, d.wide / 2];
  const plan: Poly = [{ x: p.x + dz * w, z: p.z - dx * w }, { x: q.x + dz * w, z: q.z - dx * w }, { x: q.x - dz * w, z: q.z + dx * w }, { x: p.x - dz * w, z: p.z + dx * w }];
  const region = within([plan], [c.outline]);
  if (!region.length) return null;
  const [y0, y1] = [c.base + d.y0, c.base + d.y1];
  const thick = d.thick ?? CHAMBER.deck.thick;
  const at = (t: number): XZ => ({ x: p.x + dx * t, z: p.z + dz * t });
  const low = Math.min(y0, y1);
  const foot = standsOn(c, at(y0 < y1 ? 0.15 : long - 0.15), low + 0.05);
  const open = (d.under ?? (Math.abs(y1 - y0) > 2.6 ? 'open' : 'solid')) === 'open';
  const slope = (t: number): number => y0 + ((y1 - y0) * t) / long;
  const closed = open ? closedTo(long, 0.05, (t) => { const m = y0 < y1 ? t : long - t; return slope(m) - thick - standsOn(c, at(m), slope(m) - 0.05); }) : long;
  // (`climb` always goes up, so that `closed` is measured from the foot whichever way it was written)
  const up = y0 <= y1;
  return {
    kind: 'flight', room: c.index, of: index, region, box: boxAbout(region), y0: low, y1: Math.max(y0, y1), thick, solid: Math.min(foot, low), closed,
    climb: up ? { x: p.x, z: p.z, dx, dz, long } : { x: q.x, z: q.z, dx: -dx, dz: -dz, long },
  };
}

function spiralDeck(c: ChamberLayout, d: SpiralDeck, index: number): Surface | null {
  const o = toWorld(c.frame, d.at[0], d.at[1]);
  const turned = Math.atan2(c.frame.sin, c.frame.cos);
  const up = d.y0 <= d.y1;
  const [y0, y1] = [c.base + Math.min(d.y0, d.y1), c.base + Math.max(d.y0, d.y1)];
  const from = turned + (up ? d.from : d.from + d.sweep) * DEG; // (told from its lower end)
  const sweep = (up ? d.sweep : -d.sweep) * DEG;
  const thick = d.thick ?? CHAMBER.deck.thick;
  const arc = (r: number, a0: number, a1: number, k: number): XZ[] => Array.from({ length: k + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / k;
    return { x: o.x + r * Math.sin(a), z: o.z - r * Math.cos(a) };
  });
  const whole = Math.min(Math.abs(sweep), 2 * Math.PI);
  const k = Math.max(4, Math.ceil(whole / (7.5 * DEG)));
  const ringed = whole > 2 * Math.PI - 1e-6;
  const [a0, a1] = sweep > 0 ? [from, from + whole] : [from - whole, from];
  const plan = ringed ? [arc(d.r1, 0, 2 * Math.PI, 48).slice(1)] : [[...arc(d.r1, a0, a1, k), ...arc(d.r0, a0, a1, k).reverse()]];
  const region = without(linesOf(within(plan, [c.outline])), ringed && d.r0 > 0.02 ? [arc(d.r0, 0, 2 * Math.PI, 24).slice(1)] : []);
  if (!region.length) return null;
  const rm = (d.r0 + d.r1) / 2;
  const slope = (t: number): number => y0 + ((y1 - y0) * t) / Math.abs(sweep);
  const at = (t: number): XZ => ({ x: o.x + rm * Math.sin(from + Math.sign(sweep) * t), z: o.z - rm * Math.cos(from + Math.sign(sweep) * t) });
  const foot = standsOn(c, at(0.05), y0 + 0.05);
  const closed = d.under === 'solid' ? Math.abs(sweep) : closedTo(Math.abs(sweep), 0.02, (t) => slope(t) - thick - standsOn(c, at(t), slope(t) - 0.05));
  return { kind: 'spiral', room: c.index, of: index, region, box: boxAbout(region), y0, y1, thick, solid: Math.min(foot, y0), closed: Math.min(closed, 2 * Math.PI), spiral: { x: o.x, z: o.z, r0: d.r0, r1: d.r1, from, sweep } };
}

/** A deck's surface; null for a ladder and a lift, and for what lies wholly outside the walls. The surfaces it may stand on are made before it. */
export function surfaceOf(c: ChamberLayout, d: Deck, index: number): Surface | null {
  switch (d.kind) {
    case 'floor': return floorDeck(c, d, index);
    case 'ring': return ringDeck(c, d, index);
    case 'flight': return flightDeck(c, d, index);
    case 'spiral': return spiralDeck(c, d, index);
    default: return null;
  }
}

/** A ladder; one that is drawn to end under a hatch in the roof goes on up through it. */
export function ladderOf(c: ChamberLayout, ways: readonly WayLayout[], d: Extract<Deck, { kind: 'ladder' }>, index: number): LadderLayout {
  const drawn = toWorld(c.frame, d.at[0], d.at[1]);
  const to = toWorld(c.frame, ...around(d.at, 1, d.face));
  const [dx, dz] = [to.x - drawn.x, to.z - drawn.z];
  const wall = nearestOn(c.outline, drawn.x, drawn.z);
  const o = wayOut(c.outline, wall.edge);
  const p = wall.d < 0.6 && !inside(c.outline, drawn.x, drawn.z) ? { x: wall.x - o.x * 0.12, z: wall.z - o.z * 0.12 } : drawn; // (one drawn a little outside leans on the wall)
  const head = c.base + Math.max(d.y0, d.y1);
  const through = c.hatches.filter((h) => h.up && nearestOn(h.hole, p.x, p.z).d < 1).map((h) => ways[h.way]!.sill).find((y) => y > head && y - head < SHORT);
  const { off } = CHAMBER.ladder; // (where its floors are is found when they are all made: lay.ts, mason.ts `standsBy`)
  return {
    deck: index, x: p.x, z: p.z, yaw: Math.atan2(dx, dz), y0: c.base + Math.min(d.y0, d.y1), y1: through ?? head, look: d.look ?? 'iron',
    foot: { x: p.x - dx * off, z: p.z - dz * off }, head: { x: p.x + dx * off, z: p.z + dz * off },
  };
}

export function liftOf(c: ChamberLayout, d: Extract<Deck, { kind: 'lift' }>, index: number): LiftLayout {
  const f = frameIn(c.frame, d.at, d.turn);
  const floor = outlineOf(d.shape, f);
  const reach = within(inset(floor, 0.3).map((r) => r.outer), [c.outline]);
  return { deck: index, id: d.id, floor, reach, box: boxAbout(reach.length ? reach : [{ outer: floor, holes: [] }]), x: f.x, z: f.z, yaw: Math.atan2(f.sin, -f.cos), stops: d.stops.map((y) => c.base + y), look: d.look, call: !!d.call };
}

// The edges.

/** What lies just beyond an edge at height `y`. */
interface Beyond {
  is: 'wall' | 'join' | 'open';
  drop: number;
}

const OUT = 0.06; // metres beyond an edge that is asked
const CRACK = 0.35; // a crack between a deck and a wall that no body's middle can come to: the wall's

/** What is met just beyond a place on an edge: another floor, the wall, or nothing. */
export function beyond(c: ChamberLayout, ways: readonly WayLayout[], x: number, z: number, nx: number, nz: number, y: number): Beyond {
  const [px, pz] = [x + nx * OUT, z + nz * OUT];
  for (const m of c.mouths) {
    const w = ways[m.way]!;
    if (!inThroat(w, px, pz) || inside(c.outline, px, pz)) continue;
    if (!w.walked || y >= w.sill + w.high || y < w.sill - CHAMBER.step) continue;
    return y - w.sill <= CHAMBER.step ? { is: 'join', drop: Math.max(0, y - w.sill) } : { is: 'open', drop: y - w.sill };
  }
  const solid = (qx: number, qz: number): boolean => !inside(c.outline, qx, qz) || c.masses.some((m) => m.y0 <= y + 0.1 && m.y1 > y + 0.5 && inside(m.outline, qx, qz))
    || c.surfaces.some((s) => !s.climb && !s.spiral && s.solid !== undefined && s.solid <= y + 0.1 && s.y0 > y + CHAMBER.step && s.region.some((r) => insideRegion(r, qx, qz))); // (the flank of a solid floor, in which a stair's well is cut)
  if (solid(px, pz)) return { is: 'wall', drop: 0 };
  let below = -Infinity;
  let level = Infinity;
  for (const f of floorsIn(c, px, pz)) {
    if (Math.abs(f - y) <= CHAMBER.step && Math.abs(f - y) < Math.abs(level)) level = y - f;
    if (f < y && f > below) below = f;
  }
  if (level < Infinity) return { is: 'join', drop: Math.max(0, level) };
  if (solid(x + nx * CRACK, z + nz * CRACK)) return { is: 'wall', drop: y - (below > -Infinity ? below : c.low) }; // (its side is still one: whoever stands at the crack's end must not be pressed in behind it)
  for (const far of [CRACK / 2, CRACK]) if (floorsIn(c, x + nx * far, z + nz * far).some((f) => Math.abs(f - y) <= CHAMBER.step)) return { is: 'join', drop: 0 }; // (two decks drawn a hand apart)
  return { is: 'open', drop: y - (below > -Infinity ? below : c.low) };
}

interface EdgeAsk {
  y: (x: number, z: number) => number;
  rail: (x: number, z: number) => Edge | undefined;
  sloped?: boolean; // a stair keeps its rail from its first step, though the floor beside that is within a step
  gate?: (x: number, z: number) => boolean;
}

const EVERY = 0.2;

/** The edge from `a` to `b` (its floor on the right hand), cut wherever what lies beyond it changes. */
export function edgeAlong(c: ChamberLayout, ways: readonly WayLayout[], a: XZ, b: XZ, ask: EdgeAsk): DeckEdge[] {
  const long = Math.hypot(b.x - a.x, b.z - a.z);
  if (long < 1e-4) return [];
  const [dx, dz] = [(b.x - a.x) / long, (b.z - a.z) / long];
  const at = (s: number): XZ => ({ x: a.x + dx * s, z: a.z + dz * s });
  const told = (s: number): { is: DeckEdge['is']; rail?: NonNullable<Edge>; drop: number; key: string } => {
    const p = at(Math.min(long - 1e-3, Math.max(1e-3, s)));
    const y = ask.y(p.x, p.z);
    const e = beyond(c, ways, p.x, p.z, dz, -dx, y);
    const rail = e.is === 'wall' ? null : ask.rail(p.x, p.z);
    const gate = e.is !== 'wall' && ask.gate?.(p.x, p.z);
    const railed = !!rail && !gate && !ladderAt(c, p, y) && (e.is === 'open' || (!!ask.sloped && e.drop > 0.02));
    const is = gate ? 'gate' : railed ? 'rail' : e.is;
    return { is, ...(railed && { rail: rail! }), drop: is === 'join' ? 0 : e.drop, key: `${is}${railed ? rail : ''}${is === 'wall' && e.drop > CHAMBER.step ? ' of a crack' : ''}` };
  };
  const n = Math.max(1, Math.ceil(long / EVERY));
  const out: DeckEdge[] = [];
  let start = 0;
  let now = told(0);
  let deep = now.drop;
  const close = (s: number): void => {
    if (s - start < 5e-3) return;
    const [p, q] = [at(start), at(s)];
    out.push({ a: p, b: q, ya: ask.y(p.x, p.z), yb: ask.y(q.x, q.z), is: now.is, ...(now.rail && { rail: now.rail }), drop: deep });
  };
  for (let i = 1; i <= n; i++) {
    const s = (long * i) / n;
    const next = told(s);
    if (next.key !== now.key) {
      let [lo, hi] = [(long * (i - 1)) / n, s];
      for (let k = 0; k < 5; k++) {
        const mid = (lo + hi) / 2;
        if (told(mid).key === now.key) lo = mid;
        else hi = mid;
      }
      close(hi);
      start = hi;
      deep = next.drop;
    }
    now = next;
    deep = Math.max(deep, next.drop);
  }
  close(long);
  return out;
}

/** Whether a ladder comes up to (or down from) an edge here: no rail stands before it. */
const ladderAt = (c: ChamberLayout, p: XZ, y: number): boolean =>
  c.ladders.some((l) => (Math.abs(l.y1 - y) < 0.3 || Math.abs(l.y0 - y) < 0.3) && Math.min(Math.hypot(l.x - p.x, l.z - p.z), Math.hypot((l.x + l.head.x) / 2 - p.x, (l.z + l.head.z) / 2 - p.z)) < 0.55);

/** The edges of a flat floor's plan. */
function around2(c: ChamberLayout, ways: readonly WayLayout[], region: readonly Region[], ask: EdgeAsk, hole = false): DeckEdge[] {
  const lines = region.flatMap((r) => (hole ? [[...r.outer].reverse()] : [r.outer, ...r.holes.map((h) => [...h].reverse())]));
  return lines.flatMap((p) => p.flatMap((a, i) => edgeAlong(c, ways, a, p[(i + 1) % p.length]!, ask)));
}

/** A deck's edges. All the chamber's surfaces, its ways and its masses are made. */
export function edgesOf(c: ChamberLayout, ways: readonly WayLayout[], d: Deck, s: Surface): DeckEdge[] {
  if (d.kind === 'floor') {
    const f = frameIn(c.frame, d.at, d.turn);
    const drawn = outlineOf(d.shape, f);
    const holes = (d.holes ?? []).map((h) => ({ rail: h.rail ?? null, line: outlineOf(h.shape, frameIn(f, h.at ?? [0, 0], h.turn)) }));
    const well = wells(c, s.y0);
    const rail = (x: number, z: number): Edge | undefined => {
      const hole = holes.find((h) => nearestOn(h.line, x, z).d < 0.02);
      if (hole) return hole.rail;
      return Array.isArray(d.rail) ? (d.rail as readonly Edge[])[nearestOn(drawn, x, z).edge] ?? null : (d.rail as Edge | undefined) ?? null;
    };
    return around2(c, ways, s.region, { y: () => s.y0, rail, gate: (x, z) => well.some((w) => nearestOn(w, x, z).d < 0.02) });
  }
  if (d.kind === 'ring') {
    const well = wells(c, s.y0);
    return around2(c, ways, s.region, { y: () => s.y0, rail: () => d.rail ?? null, gate: (x, z) => well.some((w) => nearestOn(w, x, z).d < 0.02) });
  }
  if (d.kind === 'flight') {
    const k = s.climb!;
    const w = d.wide / 2;
    const y = (x: number, z: number): number => s.y0 + ((s.y1 - s.y0) * Math.min(k.long, Math.max(0, (x - k.x) * k.dx + (z - k.z) * k.dz))) / k.long;
    const off = (x: number, z: number): number => (z - k.z) * k.dx - (x - k.x) * k.dz; // to the right of one who climbs
    const ends = (x: number, z: number): boolean => Math.abs(off(x, z)) < w - 0.01;
    return around2(c, ways, s.region, { y, sloped: true, rail: (x, z) => (ends(x, z) ? null : d.rail?.[off(x, z) > 0 ? 1 : 0] ?? null) }).filter((e) => !ends((e.a.x + e.b.x) / 2, (e.a.z + e.b.z) / 2) || e.is === 'open');
  }
  if (d.kind === 'spiral') {
    const p = s.spiral!;
    const rails = Array.isArray(d.rail) ? (d.rail as readonly [Edge, Edge]) : ([(d.rail as Edge | undefined) ?? null, (d.rail as Edge | undefined) ?? null] as const);
    const out: DeckEdge[] = [];
    const long = Math.abs(p.sweep);
    const at = (r: number, t: number): XZ => ({ x: p.x + r * Math.sin(p.from + Math.sign(p.sweep) * t), z: p.z - r * Math.cos(p.from + Math.sign(p.sweep) * t) });
    for (const inner of [true, false]) {
      const r = inner ? p.r0 : p.r1;
      if (r < 0.7 && inner && d.core !== 'open') continue; // (its newel)
      const n = Math.max(2, Math.ceil((long * r) / 0.5));
      for (let i = 0; i < n; i++) {
        const [t0, t1] = [(long * i) / n, (long * (i + 1)) / n];
        const [ya, yb] = [s.y0 + ((s.y1 - s.y0) * t0) / long, s.y0 + ((s.y1 - s.y0) * t1) / long];
        const [q0, q1] = [at(r, t0), at(r, t1)];
        const l = Math.hypot(q1.x - q0.x, q1.z - q0.z) || 1;
        const y = (x: number, z: number): number => ya + ((yb - ya) * ((x - q0.x) * (q1.x - q0.x) + (z - q0.z) * (q1.z - q0.z))) / (l * l);
        const forward = inner !== p.sweep > 0; // the tread on the right hand
        out.push(...edgeAlong(c, ways, forward ? q0 : q1, forward ? q1 : q0, { y, sloped: true, rail: () => rails[inner ? 0 : 1] }));
      }
    }
    for (const [t, height, way] of [[0, s.y0, -1], [long, s.y1, 1]] as const) { // its foot and its head, where they end in the air
      const [a, b] = way * p.sweep > 0 ? [at(p.r1, t), at(p.r0, t)] : [at(p.r0, t), at(p.r1, t)];
      out.push(...edgeAlong(c, ways, a, b, { y: () => height, rail: () => null }).filter((e) => e.is === 'open'));
    }
    return out;
  }
  return [];
}

/** The rim of a hole in the chamber's own floor, seen from the floor about it. */
export function rimOf(c: ChamberLayout, ways: readonly WayLayout[], region: readonly Region[], rail: Edge, gate = false): DeckEdge[] {
  return around2(c, ways, region, { y: () => c.floor, rail: () => rail, ...(gate && { gate: () => true }) }, true);
}

/** Metres of air over a place of a surface at height `y`, to the next thing over it in the chamber. */
export function airOver(c: ChamberLayout, x: number, z: number, y: number): number {
  let over = roofAt(c, x, z);
  for (const s of c.surfaces) {
    if (s.y1 <= y + 0.05 || !inBox(s.box, x, z)) continue;
    if (!s.spiral && !s.climb) {
      if (s.region.some((r) => insideRegion(r, x, z))) over = Math.min(over, s.solid ?? s.y0 - s.thick);
      continue;
    }
    for (const u of undersides(s, x, z)) if (u.y > y + 0.05) over = Math.min(over, u.under);
  }
  for (const m of c.masses) if (m.y1 > y + 0.05 && inside(m.outline, x, z)) over = Math.min(over, Math.max(y, m.y0));
  return over - y;
}

/** The heights of a stair over a place, each with the height of its underside there. */
function undersides(s: Surface, x: number, z: number): { y: number; under: number }[] {
  if (!s.region.some((r) => insideRegion(r, x, z))) return [];
  if (s.climb) {
    const t = Math.min(s.climb.long, Math.max(0, (x - s.climb.x) * s.climb.dx + (z - s.climb.z) * s.climb.dz));
    const y = s.y0 + ((s.y1 - s.y0) * t) / s.climb.long;
    return [{ y, under: t <= (s.closed ?? Infinity) ? s.solid ?? y : y - s.thick }];
  }
  const p = s.spiral!;
  const whole = Math.abs(p.sweep);
  let t = ((Math.atan2(x - p.x, -(z - p.z)) - p.from) * Math.sign(p.sweep)) % (2 * Math.PI);
  if (t < 0) t += 2 * Math.PI;
  const out: { y: number; under: number }[] = [];
  for (; t <= whole + 1e-6; t += 2 * Math.PI) {
    const y = s.y0 + ((s.y1 - s.y0) * t) / whole;
    out.push({ y, under: t <= (s.closed ?? Infinity) ? s.solid ?? y : y - s.thick });
  }
  return out;
}

export const areaIn = (r: readonly Region[]): number => r.reduce((n, q) => n + areaOf(q.outer) - q.holes.reduce((m, h) => m + areaOf(h), 0), 0);
