/**
 * The faults of a plan, in words that tell its author where and by how much (2026-12-31, docs/CHAMBERS.md §2, "Rules of the plan"). Every place is told in the plan's own metres, x and z from the
 * entrance's doorway and heights over its floor, so that what is read here can be looked up on the sheet (`node tools/dungeon_map.mjs <id> --out <dir>`) and mended in the file.
 *
 * `validate` is asked by a layout when its `errors` are first read: by the tests and the tools, never by the game, which lays plans known to be sound. It looks in turn at the chambers, at every two of them
 * that come near one another, at the ways, the decks and what they join, at whatever is placed, at the boss's hall, and last walks the whole plan (nav.ts): from the entrance to every floor by any
 * means the investigator has, and back.
 *
 * **What is no fault.** A roof or a gallery so low that one cannot stand under all of it; a deck one can only drop down from; a stair steeper on its inner side than a stair may be: what counts is the middle
 * of its tread. A wall drawn to five centimetres is as good as one drawn to a millimetre. Pure.
 */

import type { XZ } from '../../core/geom';
import { CHAMBER, type ColumnRow, type Deck, type UV } from '../../data/chambers';
import { SKINS } from '../../data/skins';
import type { DungeonLayout } from '../dungeonKit';
import { airOver, areaIn } from './decks';
import { areaOf, between, boxesMeet, boxOf, crossing, frameIn, inset, outlineOf, inside, insideRegion, nearestOn, toWorld, within, type Poly, type Region } from './outline';
import { headOver } from './mason';
import { BY, navOf, nodeAt, reached, type Nav } from './nav';
import { placed as puts, placesOf } from './puts';
import { solidsOf } from './solids';
import { floorsIn, highest, inThroat, roofAt, standsIn } from './surfaces';
import type { ChamberLayout, Mouth, Surface, WayLayout } from './types';
import { halfAt } from './ways';

const DEG = 180 / Math.PI;
const STEP = CHAMBER.step;
const BODY = CHAMBER.body;
const SLACK = 0.02; // metres by which a measure may miss what is asked of it

const m = (v: number): string => `${Math.round(v * 100) / 100} m`;

class Faults {
  said: string[] = [];
  constructor(readonly d: DungeonLayout) {}
  say(who: string, what: string): void {
    const line = `${who}: ${what}`;
    if (!this.said.includes(line)) this.said.push(line);
  }
  /** A place on the sheet. */
  at(x: number, z: number): string {
    const r = (v: number): number => Math.round(v * 10) / 10 + 0;
    return `(${r(x - this.d.origin.x)}, ${r(z - this.d.origin.z)})`;
  }
  /** A height over the entrance's floor. */
  y(v: number): string {
    return `${Math.round((v - this.d.base) * 100) / 100 + 0}`;
  }
}

const wayName = (w: WayLayout): string => `${w.a.def.id}>${w.b?.def.id ?? 'the open air'}`;

/** What a deck is called in a fault: its place in the list, counted from 0 as the author's file has it, its kind and height. */
function deckName(d: Deck, i: number): string {
  const y = 'y' in d ? ` at ${d.y}` : 'y0' in d ? ` from ${d.y0} to ${d.y1}` : '';
  return `decks[${i}], the ${d.kind === 'flight' && d.ramp ? 'ramp' : d.kind}${y}`;
}

// The chambers, each by itself and every two that are near.

function chambers(f: Faults, list: readonly ChamberLayout[]): void {
  const names = new Set<string>();
  for (const c of list) {
    const id = c.def.id;
    if (names.has(id)) f.say(id, 'there are two chambers of this name');
    names.add(id);
    if (!(c.def.skin in SKINS)) f.say(id, `there is no skin '${c.def.skin}' (data/skins.ts)`);
    const knot = crossing(c.outline);
    if (knot) f.say(id, `its outline crosses itself at ${f.at(knot.x, knot.z)}`);
    if (areaOf(c.outline) < 1.5) f.say(id, `its outline holds only ${Math.round(areaOf(c.outline) * 10) / 10} square metres`);
    const least = CHAMBER.way.leastHigh;
    if (!c.open && c.top - c.floor < least - SLACK) f.say(id, `it is ${m(c.top - c.floor)} high, and a chamber is ${m(least)} at the least`);
  }
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) apart(f, list[i]!, list[j]!);
}

/** The heights a chamber takes up over a place of the plan, its floor and roof with the solid that is kept about them; the place may lie in the thickness of its wall. */
function takes(c: ChamberLayout, x: number, z: number): { lo: number; hi: number } {
  let p = { x, z };
  if (!inside(c.outline, x, z)) {
    const on = nearestOn(c.outline, x, z);
    const far = Math.max(on.d, 1e-6);
    p = { x: on.x + ((on.x - x) / far) * 0.05, z: on.z + ((on.z - z) / far) * 0.05 };
  }
  let lo = c.floor;
  standsIn(c, p.x, p.z, (s) => { if (s.y < lo) lo = s.y; });
  const roof = c.open ? c.top : Math.min(c.top, roofAt(c, p.x, p.z));
  return { lo: lo - CHAMBER.over, hi: (Number.isFinite(roof) ? roof : c.top) + CHAMBER.over };
}

/** Places all over a region, a metre apart, and its corners. */
function places(r: readonly { outer: Poly; holes: Poly[] }[], by = 1): XZ[] {
  return r.flatMap((q) => {
    const b = boxOf(q.outer);
    const out: XZ[] = [...q.outer];
    const [nx, nz] = [Math.ceil((b.x1 - b.x0) / by), Math.ceil((b.z1 - b.z0) / by)];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const p = { x: b.x0 + ((b.x1 - b.x0) * (i + 0.5)) / nx, z: b.z0 + ((b.z1 - b.z0) * (j + 0.5)) / nz };
      if (insideRegion(q, p.x, p.z)) out.push(p);
    }
    return out;
  });
}

function apart(f: Faults, a: ChamberLayout, b: ChamberLayout): void {
  const half = CHAMBER.apart / 2;
  if (!boxesMeet(a.box, b.box, CHAMBER.apart)) return;
  if (a.low - CHAMBER.over >= b.top + CHAMBER.over || b.low - CHAMBER.over >= a.top + CHAMBER.over) return;
  const near = within(inset(a.outline, half).map((r) => r.outer), inset(b.outline, half).map((r) => r.outer));
  let worst = { by: 0.02, x: 0, z: 0, lo: 0, hi: 0 };
  for (const p of places(near)) {
    const [s, t] = [takes(a, p.x, p.z), takes(b, p.x, p.z)];
    const by = Math.min(s.hi, t.hi) - Math.max(s.lo, t.lo);
    if (by > worst.by) worst = { by, ...p, lo: Math.max(s.lo, t.lo), hi: Math.min(s.hi, t.hi) };
  }
  if (!worst.x && !worst.z && worst.hi === 0 && worst.lo === 0) return;
  const who = `${a.def.id} and ${b.def.id}`;
  const gap = between(a.outline, b.outline);
  const beside = inside(a.outline, worst.x, worst.z) && inside(b.outline, worst.x, worst.z) ? null : gap;
  if (beside !== null && beside > 1e-6) f.say(who, `their walls are ${m(gap)} apart at ${f.at(worst.x, worst.z)}, between ${f.y(worst.lo)} and ${f.y(worst.hi)}: ${m(CHAMBER.apart)} at the least, or the one a storey over the other`);
  else {
    const [upper, lower] = a.floor > b.floor ? [a, b] : [b, a];
    f.say(who, `they lie in one another at ${f.at(worst.x, worst.z)}: ${upper.def.id}, with the ${m(CHAMBER.over)} of solid under its floor, would have to be ${m(worst.by)} higher than what ${lower.def.id} takes up there, or ${lower.def.id} lower`);
  }
}

// The ways.

/** A lift of a chamber that stops at a height before a place of its wall. */
const liftAt = (c: ChamberLayout, x: number, z: number, y: number): boolean => c.lifts.some((l) => l.reach.some((r) => insideRegion(r, x, z)) && l.stops.some((s) => Math.abs(s - y) <= STEP));

/** What is wrong with a way's sill as one comes to it from within one of its chambers. */
function sillAt(f: Faults, who: string, w: WayLayout, mouth: Mouth, c: ChamberLayout, drops: boolean): void {
  const at = (by: number, side: number): XZ => ({ x: mouth.x - mouth.out.x * by - mouth.out.z * side, z: mouth.z - mouth.out.z * by + mouth.out.x * side });
  const spots = [0, -0.25, 0.25].map((s) => at(0.3, s * w.wide));
  const tried = spots.map((p) => {
    if (liftAt(c, p.x, p.z, w.sill)) return 0;
    const floor = highest(floorsIn(c, p.x, p.z), w.sill);
    return Number.isNaN(floor) ? NaN : w.sill - floor;
  });
  const good = tried.filter((d) => Math.abs(d) <= STEP + SLACK).length;
  const p = spots[0]!;
  if (good === 0) {
    const d = tried.find((q) => !Number.isNaN(q));
    if (d === undefined) f.say(who, `there is no floor before it in ${c.def.id} at ${f.at(p.x, p.z)}`);
    else if (d < 0) f.say(who, `its sill at ${f.y(w.sill)} lies ${m(-d)} under the floor of ${c.def.id} at ${f.at(p.x, p.z)}`);
    else if (!drops) f.say(who, `its sill at ${f.y(w.sill)} is ${m(d)} over the floor of ${c.def.id} at ${f.at(p.x, p.z)}: a step is ${m(STEP)} at the most; a flight or a deck must come up to it, or it is a 'drop'`);
    else if (d < CHAMBER.drop.least) f.say(who, `it drops only ${m(d)} into ${c.def.id}: ${m(CHAMBER.drop.least)} at the least, or one could climb back`);
    else if (d > CHAMBER.drop.most) f.say(who, `it drops ${m(d)} into ${c.def.id}: ${m(CHAMBER.drop.most)} at the most, or nobody lives through it`);
    return;
  }
  const over = Math.max(...spots.filter((_, i) => Math.abs(tried[i]!) <= STEP + SLACK).map((q) => airOver(c, q.x, q.z, highest(floorsIn(c, q.x, q.z), w.sill))));
  if (over < BODY.h) f.say(who, `there is ${m(over)} of air before it in ${c.def.id} at ${f.at(p.x, p.z)}, at its sill's height ${f.y(w.sill)}`);
}

/** Whether a way's head is under the roof by its opening: it has been lowered as far as a door can be (mason.ts `headFor`). */
function headAt(f: Faults, who: string, w: WayLayout, mouth: Mouth, c: ChamberLayout): void {
  const over = headOver(c, mouth, w.sill, w.head, w.wide, w.high);
  if (over > SLACK + 0.03) f.say(who, `its head at ${f.y(w.sill + w.high)} is ${m(over)} over the roof of ${c.def.id} at ${f.at(mouth.x, mouth.z)}`);
}

function ways(f: Faults, list: readonly ChamberLayout[], all: readonly WayLayout[], sealed: boolean): void {
  const { way: n } = CHAMBER;
  const ids = new Set<string>();
  for (const w of all) {
    const who = wayName(w);
    const [a, b] = [w.a.chamber!, w.b?.chamber ?? null];
    if (w.kind === 'shortcut' || w.def.id) {
      if (ids.has(w.id)) f.say(who, `another way is saved as '${w.id}': give each its own 'id'`);
      ids.add(w.id);
    }
    if (w.kind === 'hatch') {
      hatch(f, who, w, a, b!);
      continue;
    }
    if (w.walked) {
      if (w.wide < n.leastWide - SLACK) f.say(who, `it is ${m(w.wide)} broad: ${m(n.leastWide)} at the least where a body walks`);
      if (w.high < n.leastHigh - SLACK) f.say(who, `it is ${m(w.high)} high: ${m(n.leastHigh)} at the least where a body walks`);
      const at = halfAt(w.head, w.wide, w.high, BODY.h);
      if (at < BODY.r - SLACK && w.high >= n.leastHigh) f.say(who, `its ${w.head} head leaves ${m(2 * at)} at the height of one's head: make it higher, broader or flatter`);
    }
    if (b && w.long > n.longest) f.say(who, `its passage is ${m(w.long)} long: ${m(n.longest)} at the most, or make a chamber of it`);
    for (const c of list) {
      if (c === a || c === b || !boxesMeet(c.box, w.box, 0.3)) continue;
      const met = within([w.throat], inset(c.outline, 0.3).map((r) => r.outer));
      const hit = places(met, 0.5).find((p) => {
        const t = takes(c, p.x, p.z);
        return w.sill - 0.3 < t.hi - 0.2 && w.sill + w.high + 0.3 > t.lo + 0.2;
      });
      if (hit) f.say(who, `its passage goes through ${c.def.id} at ${f.at(hit.x, hit.z)}`);
    }
    for (const o of all) {
      if (o.index <= w.index || o.kind === 'hatch' || !boxesMeet(o.box, w.box) || o.sill >= w.sill + w.high + 0.1 || w.sill >= o.sill + o.high + 0.1) continue;
      const met = within([w.throat], [o.throat]);
      if (areaIn(met) > 0.02) f.say(who, `it runs into the way ${wayName(o)} at ${f.at(met[0]!.outer[0]!.x, met[0]!.outer[0]!.z)}`);
    }
    headAt(f, who, w, w.mouths[0], a);
    if (b) headAt(f, who, w, w.mouths[1]!, b);
    if (!w.walked) continue;
    sillAt(f, who, w, w.mouths[0], a, false);
    if (b) sillAt(f, who, w, w.mouths[1]!, b, w.kind === 'drop');
    if (w.kind === 'drop' && b && w.drop === 0) f.say(who, `it is a 'drop', and its sill at ${f.y(w.sill)} is level with the floor of ${b.def.id}`);
  }
  if (list.length && !sealed && !all.some((w) => w.walked && !w.b && w.a.index === 0)) f.say(list[0]!.def.id, 'it is the first chamber, and no way comes into it from the open air');
}

function hatch(f: Faults, who: string, w: WayLayout, a: ChamberLayout, b: ChamberLayout): void {
  const long = w.def.long ?? w.wide;
  if (w.def.shape ? !inset(w.throat, -0.45).length : Math.min(w.wide, long) < 0.9 - SLACK) f.say(who, `its hatch is ${w.def.shape ? 'less than that' : m(Math.min(w.wide, long))} across: 0.9 m at the least`);
  const out = w.throat.find((p) => !inside(a.outline, p.x, p.z) || !inside(b.outline, p.x, p.z));
  if (out) f.say(who, `its hatch stands out of ${inside(a.outline, out.x, out.z) ? b.def.id : a.def.id} at ${f.at(out.x, out.z)}`);
  if (Math.abs(w.sill - a.floor) > SLACK) f.say(who, `a hatch is a hole in the floor of ${a.def.id}, which lies at ${f.y(a.floor)}, not at ${f.y(w.sill)}`);
  if (w.long < 0) f.say(who, `the floor of ${a.def.id} at ${f.y(w.sill)} lies under the roof of ${b.def.id}`);
}

// The decks.

/** Whether a stair's end joins a floor: in the chamber, or in a way's passage before it. */
function joins(c: ChamberLayout, all: readonly WayLayout[], x: number, z: number, y: number): number | null {
  for (const k of c.mouths) {
    const w = all[k.way]!;
    if (w.walked && inThroat(w, x, z) && !inside(c.outline, x, z)) return Math.abs(w.sill - y);
  }
  if (!inside(c.outline, x, z)) return null;
  if (liftAt(c, x, z, y)) return 0;
  let best: number | null = null;
  for (const q of floorsIn(c, x, z)) if (best === null || Math.abs(q - y) < best) best = Math.abs(q - y);
  return best;
}

function stairEnds(f: Faults, who: string, c: ChamberLayout, all: readonly WayLayout[], ends: readonly { name: 'foot' | 'head'; y: number; wide: number; at: (by: number, side: number) => XZ }[]): void {
  for (const e of ends) {
    let best = Infinity;
    for (const [by, side] of [[0.15, 0], [0.15, -0.3], [0.15, 0.3], [0.3, 0], [0.3, -0.3], [0.3, 0.3]] as const) {
      const p = e.at(by, side);
      best = Math.min(best, joins(c, all, p.x, p.z, e.y) ?? Infinity);
    }
    for (const side of [-1, 1]) { // or one steps off its last step to the side
      const p = e.at(-0.2, side * (0.5 + 0.2 / e.wide));
      best = Math.min(best, joins(c, all, p.x, p.z, e.y) ?? Infinity);
    }
    const p = e.at(0.15, 0);
    // (a stair whose lowest steps are gone ends in the air by design: one falls from it and does not come back)
    if (e.name === 'foot' && best >= CHAMBER.drop.least && best <= CHAMBER.drop.most) continue;
    if (best > STEP + SLACK) f.say(who, `its ${e.name} at ${f.at(p.x, p.z)}, ${f.y(e.y)}, comes to ${best === Infinity ? 'the wall' : `no floor: the nearest is ${m(best)} off in height`}`);
  }
}

function decks(f: Faults, c: ChamberLayout, all: readonly WayLayout[], lifts: Set<string>): void {
  c.decks.forEach(({ def: d, surface: s }, i) => {
    const who = `${c.def.id}, ${deckName(d, i)}`;
    if (d.kind === 'ladder') return ladder(f, who, c, i);
    if (d.kind === 'lift') {
      if (lifts.has(d.id)) f.say(who, `another lift is called '${d.id}'`);
      lifts.add(d.id);
      return lift(f, who, c, i);
    }
    if (!s) {
      if (d.kind !== 'floor' || !planOf(c, d).length) f.say(who, 'it lies wholly outside the walls');
      return;
    }
    if (d.kind === 'flight' && s.climb) {
      const { x, z, dx, dz, long } = s.climb;
      const steep = Math.atan2(s.y1 - s.y0, long) * DEG;
      const most = d.ramp ? CHAMBER.climb.ramp : CHAMBER.climb.flight;
      if (steep > most + 0.6) f.say(who, `it climbs at ${Math.round(steep)} degrees, ${m(s.y1 - s.y0)} in ${m(long)}: ${most} at the most, so ${m((s.y1 - s.y0) / Math.tan(most / DEG))} long`);
      if (d.wide < 0.9 - SLACK) f.say(who, `it is ${m(d.wide)} broad: 0.9 m at the least`);
      stairEnds(f, who, c, all, [
        { name: 'foot', y: s.y0, wide: d.wide, at: (by, side) => ({ x: x - dx * by - dz * side * d.wide, z: z - dz * by + dx * side * d.wide }) },
        { name: 'head', y: s.y1, wide: d.wide, at: (by, side) => ({ x: x + dx * (long + by) - dz * side * d.wide, z: z + dz * (long + by) + dx * side * d.wide }) },
      ]);
      headroom(f, who, c, Array.from({ length: Math.ceil(long / 0.5) }, (_, k) => {
        const t = (long * (k + 0.5)) / Math.ceil(long / 0.5);
        return { x: x + dx * t, z: z + dz * t, y: s.y0 + ((s.y1 - s.y0) * t) / long };
      }));
    }
    if (d.kind === 'spiral' && s.spiral) {
      const { spiral: p } = s;
      const whole = Math.abs(p.sweep);
      const rm = (p.r0 + p.r1) / 2;
      if (d.r1 - d.r0 < 0.8 - SLACK) f.say(who, `its tread is ${m(d.r1 - d.r0)} broad: 0.8 m at the least`);
      const steep = Math.atan2(s.y1 - s.y0, whole * rm) * DEG;
      const most = d.ramp ? CHAMBER.climb.ramp : CHAMBER.climb.flight;
      if (steep > most + 0.6) f.say(who, `it climbs at ${Math.round(steep)} degrees on the middle of its tread: ${most} at the most, so a sweep of ${Math.ceil(((s.y1 - s.y0) / Math.tan(most / DEG) / rm) * DEG)} degrees`);
      const turn = ((s.y1 - s.y0) * 2 * Math.PI) / whole - s.thick;
      if (whole > 2 * Math.PI + 0.05 && turn < BODY.h + 0.1) f.say(who, `it winds over itself with ${m(turn)} of air between: ${m(BODY.h + 0.1)} at the least`);
      const on = (r: number, t: number): XZ => ({ x: p.x + r * Math.sin(p.from + Math.sign(p.sweep) * t), z: p.z - r * Math.cos(p.from + Math.sign(p.sweep) * t) });
      if (s.y1 > s.y0) {
        stairEnds(f, who, c, all, [
          { name: 'foot', y: s.y0, wide: p.r1 - p.r0, at: (by, side) => on(rm + side * (p.r1 - p.r0), -by / rm) },
          { name: 'head', y: s.y1, wide: p.r1 - p.r0, at: (by, side) => on(rm + side * (p.r1 - p.r0), whole + by / rm) },
        ]);
        const k = Math.ceil((whole * rm) / 0.5);
        headroom(f, who, c, Array.from({ length: k }, (_, q) => ({ ...on(rm, (whole * (q + 0.5)) / k), y: s.y0 + ((s.y1 - s.y0) * (q + 0.5)) / k })));
      }
    }
    if (d.kind === 'ring') {
      let least = { air: Infinity, x: 0, z: 0 };
      for (const p of places(s.region, 1.5)) {
        const on = highest(floorsIn(c, p.x, p.z), s.y0 - s.thick - STEP - 0.05);
        if (!Number.isNaN(on) && on < s.y0 - s.thick && s.y0 - s.thick - on < least.air) least = { air: s.y0 - s.thick - on, ...p };
      }
      if (least.air < CHAMBER.deck.clear - SLACK) f.say(who, `there is ${m(least.air)} of air under it at ${f.at(least.x, least.z)}: ${m(CHAMBER.deck.clear)} at the least beneath a gallery`);
    }
    if ((d.kind === 'floor' || d.kind === 'ring') && s.y0 >= c.top - 1) f.say(who, `it lies at the roof, whose crown is at ${f.y(c.top)}`);
  });
}

/** Whether a body has room over its head all the way up a stair. */
function headroom(f: Faults, who: string, c: ChamberLayout, steps: readonly { x: number; z: number; y: number }[]): void {
  let least = { air: Infinity, x: 0, y: 0, z: 0 };
  for (const p of steps) {
    if (!inside(c.outline, p.x, p.z)) continue;
    const air = airOver(c, p.x, p.z, p.y);
    if (air < least.air) least = { air, ...p };
  }
  if (least.air < BODY.h) f.say(who, `there is ${m(Math.max(0, least.air))} of air over its tread at ${f.at(least.x, least.z)}, ${f.y(least.y)}: ${m(BODY.h)} at the least`);
}

function ladder(f: Faults, who: string, c: ChamberLayout, i: number): void {
  const l = c.ladders.find((k) => k.deck === i)!;
  const long = l.y1 - l.y0;
  if (long > CHAMBER.ladder.most + SLACK) f.say(who, `it is ${m(long)} long: ${m(CHAMBER.ladder.most)} at the most between two landings`);
  if (long < 0.9) f.say(who, `it climbs ${m(long)}: its head must be over its foot by 0.9 m at the least`);
  if (!inside(c.outline, l.x, l.z)) return f.say(who, `it stands outside the walls at ${f.at(l.x, l.z)}`);
  const up = c.hatches.find((h) => h.up && (inside(h.hole, l.x, l.z) || nearestOn(h.hole, l.x, l.z).d < 0.6));
  const through = up && Math.abs(f.d.chambers!.ways[up.way]!.sill - l.y1) <= STEP;
  const over = through ? up.way : -1;
  for (const [name, o, y] of [['foot', l.foot, l.y0], ['head', l.head, l.y1]] as const) {
    const where = name === 'head' && over >= 0 ? f.d.chambers!.ways[over]!.a.chamber! : c;
    const floors = inside(where.outline, o.x, o.z) ? floorsIn(where, o.x, o.z) : [];
    const off = Math.min(Infinity, ...[...floors].map((q) => Math.abs(q - y)));
    if (off > STEP + SLACK) f.say(who, `one who gets off at its ${name} has no floor to stand on, beyond it, beside it or behind it: at ${f.at(o.x, o.z)}, ${f.y(y)}, ${off === Infinity ? 'there is none' : `the nearest is ${m(off)} off in height`}`);
  }
  if (!through && inside(c.outline, l.head.x, l.head.z) && roofAt(c, l.head.x, l.head.z) < l.y1 + BODY.h) f.say(who, `its head at ${f.y(l.y1)} has the roof ${m(roofAt(c, l.head.x, l.head.z) - l.y1)} over it: a 'hatch' way must let it through, or the roof be higher`);
  const back = { x: l.x + (l.foot.x - l.x) * 0.5, z: l.z + (l.foot.z - l.z) * 0.5 };
  for (const y of floorsIn(c, back.x, back.z)) if (y > l.y0 + STEP && y < l.y1 - 0.1) f.say(who, `a deck at ${f.y(y)} lies across it at ${f.at(back.x, back.z)}: leave a hole for it, or end it there`);
}

function lift(f: Faults, who: string, c: ChamberLayout, i: number): void {
  const l = c.lifts.find((k) => k.deck === i)!;
  const out = l.floor.find((p) => !inside(c.outline, p.x, p.z) && nearestOn(c.outline, p.x, p.z).d > SLACK);
  if (out) f.say(who, `its car stands out of the walls at ${f.at(out.x, out.z)}`);
  if (new Set(l.stops).size < 2) f.say(who, 'it has one stop: two at the least');
  const roof = Math.min(...l.floor.map((p) => roofAt(c, l.x + (p.x - l.x) * 0.95, l.z + (p.z - l.z) * 0.95)));
  const top = Math.max(...l.stops);
  if (roof < top + CHAMBER.way.leastHigh) f.say(who, `its car at its highest stop ${f.y(top)} has the roof ${m(roof - top)} over its floor: ${m(CHAMBER.way.leastHigh)} at the least`);
  for (const s of c.masses) if (s.y1 > Math.min(...l.stops) && s.y0 < top && areaIn(within([l.floor], [s.outline])) > 0.01) f.say(who, `a mass stands in its well at ${f.at(s.outline[0]!.x, s.outline[0]!.z)}`);
  for (const s of c.surfaces) if ((s.climb || s.spiral) && s.y1 > Math.min(...l.stops) && areaIn(within([l.floor], s.region.map((r) => r.outer))) > 0.05) f.say(who, `a stair stands in its well at ${f.at(l.x, l.z)}`);
}

// What is placed.

/** Whether something stands where it can: in the walls by `clear` metres, on a floor, out of pits, out of solids. */
function stands(f: Faults, who: string, c: ChamberLayout, at: UV, y: number | undefined, clear: number, strict: boolean): void {
  const p = puts(c, at, clear);
  const where = `[${at[0]}, ${at[1]}], which is ${f.at(p.x, p.z)} on the sheet,`;
  if (!inside(c.outline, p.x, p.z)) return f.say(who, `${where} is ${m(nearestOn(c.outline, p.x, p.z).d)} outside the walls`);
  const wall = nearestOn(c.outline, p.x, p.z).d;
  if (wall < clear - SLACK) f.say(who, `${where} is ${m(wall)} from the wall: ${m(clear)} at the least`);
  const floors = [...floorsIn(c, p.x, p.z)];
  const pit = c.pits.find((q) => q.region.some((r) => insideRegion(r, p.x, p.z)));
  const own = y === undefined ? undefined : c.base + y;
  if (pit?.def.kind === 'chasm' && !floors.some((q) => q > pit.floor + 1)) return f.say(who, `${where} is over the chasm`);
  if (pit && pit.water !== null && pit.water - pit.floor > CHAMBER.wade && (own ?? pit.floor) < pit.water) return f.say(who, `${where} is in deep water`);
  if (!floors.length) return f.say(who, `${where} is over a hole in the floor`);
  if (own !== undefined && strict) {
    const off = Math.min(...floors.map((q) => Math.abs(q - own)));
    if (off > STEP + 0.15) f.say(who, `${where} has no floor at ${y}: the nearest is ${m(off)} off (${floors.map((q) => f.y(q)).join(', ')} are there)`);
  }
  const level = own ?? Math.max(...floors);
  for (const s of c.masses) if (s.y0 < level + 1 && s.y1 > level + STEP && inside(s.outline, p.x, p.z)) f.say(who, `${where} is inside a mass`);
  for (const k of c.columns) if (k.y0 < level + 1 && k.y1 > level + STEP && Math.hypot(k.x - p.x, k.z - p.z) < k.r + Math.min(clear, 0.2)) f.say(who, `${where} is inside a pillar`);
}

/** The way in whose mouth a place lies, at its height. */
function inMouth(c: ChamberLayout, all: readonly WayLayout[], x: number, z: number, y: number, deep: number): WayLayout | null {
  for (const k of c.mouths) {
    const w = all[k.way]!;
    if (!w.walked || Math.abs(w.sill - y) > 1) continue;
    const by = (k.x - x) * k.out.x + (k.z - z) * k.out.z;
    const side = Math.abs((x - k.x) * -k.out.z + (z - k.z) * k.out.x);
    if (by > -0.1 && by < deep && side < w.wide / 2 - 0.05) return w;
  }
  return null;
}

function placed(f: Faults, c: ChamberLayout, all: readonly WayLayout[]): void {
  const { def } = c;
  const id = def.id;
  (def.foes ?? []).forEach((o, i) => {
    const who = `${id}, foes[${i}] (${o.id})`;
    stands(f, who, c, o.at, o.y, 0.35, true);
    for (const w of o.walk ?? []) stands(f, `${who}, on its round`, c, w, o.y, 0.3, false);
  });
  const finds = [['sign', def.sign, 0.5], ['gate', def.gate, 0.4], ['tome', def.tome, 0.15], ['hoard', def.hoard, 0.15], ['vial', def.vial, 0.15], ['weapon', def.weapon, 0.15], ['ally', def.ally, 0.35]] as const;
  for (const [name, o, clear] of finds) {
    if (!o) continue;
    stands(f, `${id}, its ${name}`, c, o.at, o.y, clear, true);
    const p = puts(c, o.at, clear);
    const w = inMouth(c, all, p.x, p.z, o.y === undefined ? c.floor : c.base + o.y, 0.6);
    if (w) f.say(`${id}, its ${name}`, `it stands in the mouth of the way ${wayName(w)}`);
  }
  if (def.sign) stands(f, `${id}, where one rests at its sign`, c, def.sign.rest, def.sign.y, 0.35, false);
  for (const [name, at] of [['cache', def.cache], ['box', def.box]] as const) if (at) stands(f, `${id}, its ${name}`, c, at, undefined, 0.15, false);
  (def.set ?? []).forEach((o, i) => {
    const who = `${id}, set[${i}] (${o.id})`;
    for (const p of placesOf(c, all, o)) {
      if (!inside(c.outline, p.x, p.z) && nearestOn(c.outline, p.x, p.z).d > 0.05) f.say(who, `it stands ${m(nearestOn(c.outline, p.x, p.z).d)} outside the walls at ${f.at(p.x, p.z)}`);
      if (o.y !== undefined || o.walk) continue;
      if (inside(c.outline, p.x, p.z) && !floorsIn(c, p.x, p.z).length) f.say(who, `there is no floor under it at ${f.at(p.x, p.z)}`);
      const w = inMouth(c, all, p.x, p.z, p.y, 0.5);
      if (w) f.say(who, `it stands in the mouth of the way ${wayName(w)} at ${f.at(p.x, p.z)}`);
    }
  });
  (def.columns ?? []).forEach((r: ColumnRow, i) => {
    for (const k of c.columns) {
      if (k.def !== r) continue;
      if (!inside(c.outline, k.x, k.z)) f.say(`${id}, columns[${i}]`, `a pillar stands outside the walls at ${f.at(k.x, k.z)}`);
      const w = inMouth(c, all, k.x, k.z, k.y0, 0.5);
      if (w) f.say(`${id}, columns[${i}]`, `a pillar stands in the mouth of the way ${wayName(w)}`);
    }
  });
  (def.pits ?? []).forEach((p, i) => {
    const q = c.pits[i]!;
    const who = `${id}, pits[${i}], the ${p.kind}`;
    if (!q.region.length) return f.say(who, 'it lies wholly outside the walls');
    if (q.floor >= c.floor) f.say(who, `its bed at ${f.y(q.floor)} is not under the floor at ${f.y(c.floor)}`);
    if (q.water !== null && (q.water <= q.floor || q.water > c.floor + SLACK)) f.say(who, `its water at ${f.y(q.water)} does not lie between its bed at ${f.y(q.floor)} and the floor at ${f.y(c.floor)}`);
  });
}

function bossHall(f: Faults, c: ChamberLayout, all: readonly WayLayout[], first: boolean): void {
  const { def } = c;
  if (!def.boss) return;
  const id = def.id;
  const doors = all.filter((w) => w.walked && (w.a.chamber === c || w.b?.chamber === c));
  if (doors.length !== 1 && !first) f.say(id, `a boss's hall keeps one way in for its fog, and it has ${doors.length}${doors.length ? `: ${doors.map(wayName).join(', ')}` : ''}`);
  if (def.bossAt) stands(f, `${id}, where its boss stands`, c, def.bossAt, undefined, 0.8, false);
  if (!def.ring) return;
  const o = toWorld(c.frame, def.ring.at[0], def.ring.at[1]);
  const { r } = def.ring;
  const out = inside(c.outline, o.x, o.z) ? nearestOn(c.outline, o.x, o.z).d : 0;
  if (out < r - SLACK) f.say(id, `its ring of ${m(r)} goes ${m(r - out)} into the wall`);
  const clear = (what: string, d: number): void => { if (d < r - 0.3) f.say(id, `${what} stands in its ring, ${m(r - d)} within it`); };
  for (const p of c.pits) for (const q of p.region) clear(`pits[${p.index}], the ${p.def.kind},`, inside(q.outer, o.x, o.z) ? 0 : nearestOn(q.outer, o.x, o.z).d);
  for (const k of c.columns) clear('a pillar', Math.hypot(k.x - o.x, k.z - o.z) - k.r);
  for (const s of c.masses) clear('a mass', inside(s.outline, o.x, o.z) ? 0 : nearestOn(s.outline, o.x, o.z).d);
  for (const s of c.surfaces) {
    if (s.kind === 'floor' || s.kind === 'basin' || s.kind === 'pool' || s.kind === 'chasm' || s.y0 - s.thick > c.floor + 4 || s.y1 <= c.floor + STEP) continue;
    for (const q of s.region) clear(deckName(def.decks![s.of]!, s.of), inside(q.outer, o.x, o.z) ? 0 : nearestOn(q.outer, o.x, o.z).d);
  }
}

// The whole of it, walked.

const isPlain = (s: Surface): boolean => s.kind !== 'chasm';

function walked(f: Faults, list: readonly ChamberLayout[], all: readonly WayLayout[], nav: Nav): void {
  const door = all.find((w) => w.walked && !w.b && w.a.index === 0);
  const from = door ? nodeAt(nav, door.x, door.sill, door.z) : nodeAt(nav, list[0]!.frame.x, list[0]!.floor, list[0]!.frame.z);
  if (from < 0) return f.say(list[0]!.def.id, 'nobody can stand in it');
  // A barred door is passed from its `a` alone until it has been opened from there, and then from both.
  const barred = (w: number, a: number): boolean => all[w]!.kind === 'shortcut' && nav.room[a] !== all[w]!.a.index && nav.way[a] !== w;
  const first = reached(nav, [from], BY.all, { shut: barred });
  const opened = new Set(all.filter((w) => w.kind === 'shortcut' && hasPlace(nav, first, w.index)).map((w) => w.index));
  const to = reached(nav, [from], BY.all, { shut: (w, a) => !opened.has(w) && barred(w, a) });
  const back = reached(nav, [from], BY.all, { back: true, shut: (w, a) => !opened.has(w) && barred(w, a) });
  const stood = new Set<number>(); // the chambers in which there is a place at all
  const come = new Set<number>(); // ...and those that are come to
  for (let n = 0; n < nav.n; n++) {
    if (nav.way[n]! >= 0) continue;
    stood.add(nav.room[n]!);
    if (to[n]) come.add(nav.room[n]!);
  }
  // (a chamber that is only looked into, through windows and over balconies or down a well nobody lives to the bottom of, is there to be seen)
  const only = (c: ChamberLayout): boolean => !all.some((w) => w.walked && (w.a.chamber === c || w.b?.chamber === c) && !(w.kind === 'hatch' && w.drop > CHAMBER.drop.most && !c.ladders.length));
  const lost = list.filter((c) => stood.has(c.index) && !come.has(c.index) && !only(c));
  if (lost.length) { // said once, and by the ways at which one is stopped: the rest follow from them
    const stops = all.filter((w) => w.b && come.has(w.a.index) !== come.has(w.b.index) && stood.has(w.a.index) && stood.has(w.b.index) && w.walked);
    f.say(lost.map((c) => c.def.id).join(', '), `nobody can come there from the entrance${stops.length ? `; it ends at the way${stops.length > 1 ? 's' : ''} ${stops.map((w) => `${wayName(w)} at ${f.at(w.x, w.z)}`).join(', ')}` : ', by any way'}`);
  }
  for (const c of list) {
    const count = new Map<number, { all: number; to: number; back: number; lost: number }>();
    for (let n = 0; n < nav.n; n++) {
      if (nav.room[n] !== c.index || nav.way[n]! >= 0) continue;
      const k = count.get(nav.on[n]!) ?? { all: 0, to: 0, back: 0, lost: n };
      k.all++;
      k.to += to[n]!;
      k.back += to[n]! && back[n]! ? 1 : 0;
      if (to[n] && !back[n]) k.lost = n;
      count.set(nav.on[n]!, k);
    }
    if (!count.size) f.say(c.def.id, 'there is no place in it where a body can stand');
    if (!come.has(c.index)) continue;
    for (const [on, k] of [...count].sort((a, b) => a[0] - b[0])) {
      const d = on < 0 ? null : c.def.decks![on]!;
      const s = on < 0 ? c.surfaces[0]! : c.decks[on]!.surface;
      if ((!s || !isPlain(s) || areaIn(on < 0 ? c.ground : s.region) < 1.2) && d?.kind !== 'lift') continue;
      if (!k.to && s && ((on < 0 && deepUnder(nav, to, c)) || plinth(s) || (on >= 0 && (c.decks[on]!.laid || (d?.kind === 'floor' && d.seen))))) continue;
      const who = d ? `${c.def.id}, ${deckName(d, on)}` : `${c.def.id}, its floor`;
      const p = { x: nav.x[k.lost]!, z: nav.z[k.lost]! };
      if (!k.to) f.say(who, `nobody can come to it (at ${f.at(p.x, p.z)}, ${f.y(nav.y[k.lost]!)})${on < 0 || !s ? '' : s.solid === undefined ? '; if it is only to be looked at, say `seen: true`' : '; if nobody is to, make it a mass'}`);
      else if (k.back < k.to * 0.5) f.say(who, `one who comes to it cannot leave it again (at ${f.at(p.x, p.z)}, ${f.y(nav.y[k.lost]!)})`);
    }
    for (const { def: d, surface: s, index } of c.decks) {
      if (s && s.kind !== 'flight' && !count.has(index) && areaIn(s.region) > 2.5 && !eaten(c, d, s) && broad(s)) f.say(`${c.def.id}, ${deckName(d, index)}`, 'there is no room on it for a body to stand');
    }
    for (const l of c.lifts) {
      for (const y of new Set(l.stops)) {
        let landed = false;
        for (let n = 0; n < nav.n && !landed; n++) {
          if (nav.room[n] !== c.index || nav.on[n] !== l.deck || Math.abs(nav.y[n]! - y) > 0.01) continue;
          for (let k = nav.start[n]!; k < nav.start[n + 1]!; k++) if (nav.by[k] === BY.lift && nav.on[nav.to[k]!] !== l.deck) landed = true;
        }
        if (!landed) f.say(`${c.def.id}, ${deckName(c.def.decks![l.deck]!, l.deck)}`, `there is no floor to step on to where it stops at ${f.y(y)}`);
      }
    }
  }
}

/** Whether a way's passage holds a place that has been come to. */
function hasPlace(nav: Nav, to: Uint8Array, way: number): boolean {
  for (let n = 0; n < nav.n; n++) if (nav.way[n] === way && to[n]) return true;
  return false;
}

/** Whether a chamber's own floor lies deeper under all that is come to in it than a body falls and lives: the bottom of a gorge with a bridge over it, where nobody is to come. */
function deepUnder(nav: Nav, to: Uint8Array, c: ChamberLayout): boolean {
  for (let n = 0; n < nav.n; n++) if (nav.room[n] === c.index && to[n] && nav.y[n]! <= c.floor + CHAMBER.drop.most) return false;
  return true;
}

/** Whether a deck is but a block of stone (an altar's, a tomb's, a pier's top) that is not there to be stood on. */
const plinth = (s: Surface): boolean => s.solid !== undefined && s.y0 - s.solid <= 2 && areaIn(s.region) < 8;

/** Whether the stair that goes through a deck has taken most of it: the landing drawn in the course of a winding stair, whose treads are its floor. */
const eaten = (c: ChamberLayout, d: Deck, s: Surface): boolean => d.kind === 'floor' && areaIn(s.region) < 0.7 * areaIn(planOf(c, d));

/** What of a flat deck lies within the walls, as it was drawn. */
const planOf = (c: ChamberLayout, d: Extract<Deck, { kind: 'floor' }>): Region[] => within([outlineOf(d.shape, frameIn(c.frame, d.at, d.turn))], [c.outline]);

/** Whether a surface is anywhere broad enough for a body: a shelf is not. */
const broad = (s: Surface): boolean => s.region.some((r) => inset(r.outer, -BODY.r).length > 0);

/** Every fault of a laid plan. */
export function validate(d: DungeonLayout): string[] {
  const q = d.chambers!;
  const f = new Faults(d);
  if (!q.list.length) return ['there is no chamber in it'];
  chambers(f, q.list);
  ways(f, q.list, q.ways, !!d.def.sealed);
  const lifts = new Set<string>();
  for (const c of q.list) {
    decks(f, c, q.ways, lifts);
    placed(f, c, q.ways);
    bossHall(f, c, q.ways, c.index === 0);
  }
  walked(f, q.list, q.ways, navOf(d, solidsOf(d)));
  return f.said;
}

