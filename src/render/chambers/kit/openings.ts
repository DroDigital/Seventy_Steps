/**
 * Doorways and gateways, from a postern to a church's west door: the orders of the arch in cut stones, the jambs in courses with their nook shafts, the impost, the hood,
 * the tympanum, the thickness of the wall in passing, the trodden threshold. The wall about it is cut by the outlines it gives back (`wall.ts`).
 *
 * The opening's middle is the origin, its sill at y = 0 (or `head.sill`), the wall's front face z = 0 and its back z = -thick. What rises over it is drawn from the same
 * centres, so an order is as thick at the crown as at the foot.
 */

import { archLine, headLine, lineLength, riseOf, springOf, widen, type Head } from './curve';
import { clamp, dim, lerp, noise2, Parts, stream, type Slot, type Tone, type V2, type V3 } from './mesh';
import { moulding, pen, rod, type MouldingName, type Pen, type Profile } from './profile';
import { block, loft, lump, stone } from './stone';
import { archTrack, freeTrack, ringTrack, runTrack, sweep, type SweepOptions } from './sweep';

/** How an order's arris is worked. */
export type Arris = 'square' | 'chamfer' | 'round' | 'roll' | 'hollow' | 'gothic';

export interface FaceOptions {
  orders?: number; // how many the arch steps back in (1)
  step?: number; // metres each is broad (0.26)
  recess?: number; // metres each lies behind the last (0.2)
  arris?: Arris; // ('chamfer')
  shafts?: boolean; // a shaft in the nook of every order but the first
  impost?: MouldingName | null; // what the arch springs from; none: its mouldings run down to the floor
  hood?: MouldingName | null;
  keystone?: boolean;
  relieving?: boolean; // an arch in the wall over a flat head, to take the weight off it
  voussoir?: number; // metres of arch to a stone (0.24)
  course?: number; // metres to a stone of the jambs (0.34)
  proud?: number; // how far its face stands before the wall's (0.015)
  quoins?: boolean; // every other stone of the jambs runs on into the wall (so where the face is plain)
  close?: boolean; // false: its joints are not cut and its rounds are coarser, for an arch that is never nearer than a few metres
  legs?: false; // the arch alone, springing from what stands under it: an arcade's (arcade.ts)
}

export interface OpeningOptions extends FaceOptions {
  head: Head;
  thick: number; // of the wall
  slot?: Slot; // its dressed stone ('trim')
  inner?: Slot; // the passage's own wall ('wall')
  back?: FaceOptions | null; // the other side: its own orders, or null for a bare edge
  splay?: number; // metres the passage widens to each side on its way back
  rebate?: number; // the check a door shuts against (0.07)
  tympanum?: boolean; // the arch filled over a flat lintel: the way is then as high as the springing
  threshold?: 'worn' | 'flat' | null;
  foot?: number; // metres the holes go below the sill (0.5: under the floor; a window's: 0.02)
  steps?: number; // up to it from the front
  tread?: number; // metres (0.32); each 0.17 high
  seed?: number;
  tone?: Tone;
}

export interface Opening {
  parts: Parts;
  front: V2[]; // the hole to cut in the wall's front face, as (x, y) with y from the floor
  back: V2[]; // ...and in its back, as seen from the front (turn x about for one drawn from behind)
  door: number; // z where a leaf stands, its back to the check
  spring: number; // metres up to where the arch leaves the jambs
}

const LAP = 0.025; // metres a stone runs on behind its neighbour, so that no line of light is ever between them

/** The outline of one order: its hidden outer edge, its face, its arris, its soffit going back. x away from the opening, y out of the wall. */
function orderLine(wide: number, deep: number, arris: Arris, last: boolean, behind: boolean, close = true): Profile {
  const c = Math.min(wide, deep) * 0.32;
  const great = !close ? -2 : Math.min(wide, deep) > 0.3 ? 3 : 0; // (a church door's rolls are as thick as an arm)
  const p: Pen = last ? pen(wide, -LAP * 2, Math.max(3, 3 + great)).to(wide, 0) : pen(wide + LAP, 0, Math.max(3, 3 + great));
  switch (arris) {
    case 'square': p.to(0.008, 0).to(0, -0.008); break;
    case 'chamfer': p.to(c, 0).to(0, -c); break;
    case 'round': p.to(c, 0).quarter(0, -c, false, 4); break;
    case 'hollow': p.to(c, 0).to(c, -0.012).quarter(0.012, -c, true, 4).to(0, -c); break;
    case 'roll': {
      const q = c * 1.25;
      p.to(q, 0).to(q, -q * 0.16).roll(q * 0.16, -q, q * 0.6, 6 + great).to(0, -q);
      break;
    }
    case 'gothic': {
      // Out of the face a hollow, a filleted roll on the arris, a second hollow into the soffit.
      const q = Math.min(wide, deep) * 0.62;
      p.to(q, 0).to(q, -0.01).roll(q * 0.56, -q * 0.12, -q * 0.2, Math.max(2, 3 + Math.sign(great) * 2)).roll(q * 0.12, -q * 0.56, q * 0.34, 5 + great).roll(0.01, -q, -q * 0.2, Math.max(2, 3 + Math.sign(great) * 2)).to(0, -q);
      break;
    }
  }
  p.to(0, -deep - (behind ? LAP : 0));
  return p.done();
}

/** A jamb cut back for a shaft to stand in its nook. */
function nookLine(wide: number, deep: number, last: boolean, behind: boolean): Profile {
  const q = Math.min(wide, deep) * 0.74;
  const p = last ? pen(wide, -LAP * 2).to(wide, 0) : pen(wide + LAP, 0);
  return p.to(q + 0.01, 0).to(q, -0.01).to(q, -q).to(0, -q).to(0, -deep - (behind ? LAP : 0)).done();
}

/** Where the joints of an arch lie along it: an odd number of stones, so that one is the key; under a point, an even one, which meet there. */
export function voussoirs(length: number, each: number, keyed: boolean): number[] {
  const half = Math.max(1, Math.round((length / each - (keyed ? 1 : 0)) / 2));
  const n = half * 2 + (keyed ? 1 : 0);
  return [...Array(n - 1).keys()].map((i) => (length * (i + 1)) / n);
}

const POINTED: ReadonlySet<string> = new Set(['pointed', 'lancet', 'equilateral', 'fourcentred', 'ogee']);

interface FaceWork {
  out: Parts;
  head: Head;
  o: FaceOptions & { slot: Slot; seed: number; tone?: Tone };
  check: number; // the door's rebate behind the innermost order
}

/** One side of an opening: what is seen of it from before the wall. Returns how deep its orders go and how broad it is in all. */
function faceWork({ out, head, o, check }: FaceWork): { deep: number; wide: number } {
  const n = o.orders ?? 1;
  const [step, recess] = [o.step ?? 0.26, o.recess ?? 0.2];
  const arris = o.arris ?? 'chamfer';
  const proud = o.proud ?? 0.015;
  const slot = o.slot;
  const spring = springOf(head);
  const sill = head.sill ?? 0;
  const foot = 0.04; // into the floor
  const arched = !['flat', 'trapezoid', 'slab', 'broken', 'corbelled'].includes(head.kind);
  const close = o.close !== false;
  const base: SweepOptions = { slot, tone: o.tone, proud: 0.006, joint: close ? 0.007 : 0, deep: 0.012, vary: close ? 0.1 : 0.14 };
  for (let k = 0; k < n; k++) { // from the innermost out
    const off = k * step;
    const z = proud - (n - 1 - k) * recess;
    const last = k === n - 1;
    const deep = k === 0 ? recess + 0.02 : recess;
    const seed = o.seed * 7 + k * 3;
    const nook = !!o.shafts && k > 0;
    const inner = (p: Profile): Profile => (k || !check ? p : { closed: false, knots: [...p.knots, { x: check + LAP, y: -deep, soft: false }] });
    const jamb = inner(nook ? nookLine(step, deep, last, k > 0) : orderLine(step, deep, o.impost && arris === 'gothic' ? 'chamfer' : arris, last, k > 0, close));
    const arch = inner(orderLine(step, deep, arris, last, k > 0, close));
    const [whole, course] = [headLine(head, off, 8, foot), o.course ?? 0.34];
    if (arched) {
      const top = archLine(head, off, Math.max(6, Math.round(8 * Math.sqrt(head.wide / 1.6))));
      const straight = !o.impost && !nook && o.legs !== false;
      const rise = spring - sill + foot;
      const x = head.wide / 2 + off;
      const shoulder = Math.abs(Math.abs(top[0][0]) - x) > 1e-3; // a segment's skewback
      const length = lineLength(top);
      const cuts = voussoirs(length, o.voussoir ?? 0.24, !POINTED.has(head.kind));
      const legs = [...Array(Math.max(1, Math.round(rise / course))).keys()].map((i) => (rise * i) / Math.max(1, Math.round(rise / course))).slice(1);
      if (straight && !shoulder) {
        const line: V2[] = [[-x, sill - foot], ...top, [x, sill - foot]];
        const all = [...legs, rise, ...cuts.map((c) => rise + c), rise + length, ...legs.map((l) => rise + length + (rise - l)).reverse()];
        sweep(out, arch, archTrack(line, z), { ...base, seed, stones: all });
      } else {
        sweep(out, arch, archTrack(top, z), { ...base, seed, stones: cuts, start: 'flat', end: 'flat' });
        if (o.legs === false) continue;
        // A flat arch leans on its jambs aslant: the last stone of each is cut to it.
        const skew = shoulder && (head.kind === 'segment' || head.kind === 'round');
        const r = (head.wide / 2) ** 2 / (2 * riseOf(head)) + riseOf(head) / 2;
        const until = skew ? spring - Math.min(0.28, rise * 0.4) : top[0][1];
        const own = legs.filter((l) => l < until - sill + foot - 0.1);
        for (const side of [-1, 1]) {
          const leg: V2[] = side < 0 ? [[-x, sill - foot], [-x, until]] : [[x, until], [x, sill - foot]];
          const long = until - sill + foot;
          sweep(out, jamb, archTrack(leg, z), { ...base, seed: seed + side, stones: side < 0 ? own : own.map((l) => long - l).reverse(), start: side < 0 ? 'open' : 'flat', end: side < 0 ? 'flat' : 'open' });
          if (!skew) continue;
          const a = head.wide / 2;
          const over = (t: number): number => spring + ((t * r) / a) * ((spring - (spring + riseOf(head) - r)) / r) + 0.004;
          const c: V3[] = [];
          for (let i = 0; i < 8; i++) {
            const far = (i & 1) === (side > 0 ? 1 : 0);
            const [px, t] = far ? [x + step + (last ? 0 : LAP), off - step] : [x, off];
            c.push([side * px, i & 2 ? over(t) : until, i & 4 ? z : z - deep - (k ? LAP : 0)]);
          }
          stone(out, c, { slot, tone: o.tone, seed: seed + 30 + side, bevel: 0.01, rough: 0.002, skip: ['-z'] });
        }
      }
    } else if (head.kind === 'corbelled') {
      corbels(out, head, off, z, step, deep + LAP, last, o, seed);
    } else if (head.kind === 'flat' || head.kind === 'trapezoid') {
      // Jambs in courses and one stone across them, borne a hand's breadth on each side.
      const [tl, tr] = [whole[1], whole[whole.length - 2]];
      const feet = [whole[0], whole[whole.length - 1]];
      const y = tl[1];
      const at = (a: V2, b: V2): V2 => [lerp(a[0], b[0], (y - a[1]) / (b[1] - a[1])), y];
      const rise = y - feet[0][1];
      const legs = [...Array(Math.max(1, Math.round(rise / course))).keys()].map((i) => (rise * i) / Math.max(1, Math.round(rise / course))).slice(1);
      sweep(out, jamb, archTrack([feet[0], at(feet[0], tl)], z), { ...base, seed, stones: legs, end: 'flat' });
      sweep(out, jamb, archTrack([at(feet[1], tr), feet[1]], z), { ...base, seed: seed + 1, stones: legs.map((l) => rise - l).reverse(), start: 'flat' });
      const bear = step * (last ? 0.62 : 0.3);
      const tall = Math.max(step * 1.15, (tr[0] - tl[0]) * 0.13);
      const [l, q] = [at(feet[0], tl)[0] - step * (last ? 1 : 1) - bear, at(feet[1], tr)[0] + step + bear];
      const front = z + 0.02;
      const back = z - deep - (k ? LAP : 0);
      const c: V3[] = [];
      for (let i = 0; i < 8; i++) c.push([i & 1 ? q : l, i & 2 ? y + tall : y, i & 4 ? front : back]);
      stone(out, c, { slot, seed: seed + 5, bevel: 0.022, rough: 0.008, tone: o.tone });
    }
  }
  const wide = n * step;
  if (o.legs !== false && (o.quoins ?? (arris !== 'gothic' && !o.shafts && n < 3 && head.kind !== 'corbelled'))) quoins(out, head, wide, proud, o, spring);
  if (o.shafts && n > 1 && o.legs !== false) nookShafts(out, head, n, step, recess, proud, o, spring, sill);
  if (arched && o.impost && o.legs !== false) imposts(out, head, n, step, recess, proud, o, spring);
  if (o.hood) {
    const p = moulding(o.hood);
    const turned: Profile = { closed: false, knots: [...p.knots].reverse().map((q) => ({ x: q.y, y: q.x, soft: q.soft })) }; // its foot to the arch, its back to the wall
    const line = arched ? archLine(head, wide + 0.004, 12) : flatHood(head, wide + (head.wide + wide * 2) * 0.09);
    sweep(out, turned, archTrack(line, 0), { slot, tone: o.tone, seed: o.seed + 91, stones: 0.62, start: 'flat', end: 'flat' });
    const p0 = line[0];
    if (arched) for (const s of [-1, 1]) block(out, [s * Math.abs(p0[0]) + s * 0.08, p0[1] - 0.17, 0.07], [0.19, 0.2, 0.2], { slot, tone: o.tone, seed: o.seed + 95 + s, bevel: 0.03 }); // what its ends rest on
  }
  if (o.keystone && arched) {
    const top = spring + (head.high + sill - spring);
    const [a, b, h] = [0.075, 0.11, wide + 0.09];
    const c: V3[] = [];
    for (let i = 0; i < 8; i++) {
      const up = i & 2;
      c.push([(i & 1 ? 1 : -1) * (up ? b : a) * Math.max(1, Math.sqrt(head.wide / 2)), top + (up ? h : -0.035), i & 4 ? proud + 0.055 : -0.2]);
    }
    stone(out, c, { slot, tone: o.tone, seed: o.seed + 97, bevel: 0.016, skip: ['-z'] });
  }
  if (o.relieving) {
    const w = head.wide + wide * 2.1;
    const y = sill + head.high + Math.max(step * 1.15, head.wide * 0.13) + 0.1;
    const line = archLine({ kind: 'segment', wide: w, high: w * 0.2, rise: w * 0.19, sill: y }, 0, 8);
    sweep(out, pen(0.32, -0.04).to(0.32, 0.012).to(0, 0.012).to(0, -0.04).done(), archTrack(line, 0), { slot, tone: o.tone, seed: o.seed + 99, stones: voussoirs(lineLength(line), 0.17, true), start: 'flat', end: 'flat' });
  }
  return { deep: (n - 1) * recess + recess + 0.02 - proud, wide };
}

/** Courses that each reach a little farther over the way than the one beneath, and a slab where they nearly meet: the door of those who had no arch. */
function corbels(out: Parts, head: Head, off: number, z: number, step: number, deep: number, last: boolean, o: FaceWork['o'], seed: number): void {
  const [spring, sill] = [springOf(head), head.sill ?? 0];
  const r = stream(seed);
  const at = headLine(head, off, 8, 0);
  const course = 0.36;
  const n = Math.max(1, Math.round((spring - sill) / course));
  const put = (inner: number, y0: number, y1: number, i: number): void => {
    for (const s of [-1, 1]) {
      const w = step + (last ? (i % 2) * 0.16 + r() * 0.1 : LAP);
      const from = Math.abs(inner);
      block(out, [s * (from + w / 2), y0 - (i ? 0 : 0.04), z - deep / 2], [w, y1 - y0 + (i ? 0 : 0.04), deep], { slot: o.slot, tone: o.tone, seed: seed * 9 + i * 2 + s, bevel: 0.016, rough: 0.006, skip: ['-z'] });
    }
  };
  let i = 0;
  for (; i < n; i++) put(head.wide / 2 + off, sill + ((spring - sill) * i) / n, sill + ((spring - sill) * (i + 1)) / n, i);
  const left = at.filter((p) => p[0] < -1e-6 && p[1] > spring - 1e-6);
  let y = spring;
  for (let k = 0; k + 1 < left.length; k++) {
    if (left[k + 1][1] - left[k][1] < 1e-3) continue;
    put(left[k][0], y, left[k + 1][1], i++);
    y = left[k + 1][1];
  }
  const top = Math.abs(left[left.length - 1][0]);
  block(out, [0, y, z - deep / 2], [top * 2 + step * 1.6, 0.32, deep], { slot: o.slot, tone: o.tone, seed: seed * 9 + 77, bevel: 0.02, rough: 0.01, skip: ['-z'] });
}

const flatHood = (h: Head, off: number): V2[] => {
  const x = h.wide / 2 + off * 0.8;
  const y = (h.sill ?? 0) + h.high + off;
  return [[-x, y - 0.42], [-x, y], [x, y], [x, y - 0.42]];
};

/** The long stones among the jamb's short ones, that tie it into the wall. */
function quoins(out: Parts, head: Head, wide: number, proud: number, o: FaceWork['o'], spring: number): void {
  const sill = head.sill ?? 0;
  const course = o.course ?? 0.34;
  const n = Math.max(1, Math.round((spring - sill + 0.04) / course));
  const tall = (spring - sill + 0.04) / n;
  const r = stream(o.seed + 700);
  const lean = head.kind === 'trapezoid' ? (head.lean ?? head.wide * 0.18) / 2 / head.high : 0;
  for (let i = 0; i < n - (head.kind === 'trapezoid' ? 1 : 0); i++) {
    if (i % 2) continue;
    for (const s of [-1, 1]) {
      const w = 0.1 + r() * 0.09;
      const y = sill - 0.04 + i * tall;
      const x = head.wide / 2 + wide - lean * (y - sill + tall / 2) - 0.02;
      block(out, [s * (x + w / 2), y + 0.007, proud - 0.053], [w + 0.02, tall - 0.014, 0.1], { slot: o.slot, tone: o.tone, seed: o.seed * 11 + i * 2 + s, bevel: 0.012, rough: 0.003, skip: ['-z', s > 0 ? '-x' : '+x'] });
    }
  }
}

/** The band at the springing: it follows every step of the jamb, and is mitred round each. */
function imposts(out: Parts, head: Head, n: number, step: number, recess: number, proud: number, o: FaceWork['o'], spring: number): void {
  const p = moulding(o.impost!, clamp(step * 0.85, 0.14, 0.5), clamp(step * 0.36, 0.06, 0.24));
  const high = Math.max(...p.knots.map((k) => k.y));
  for (const s of [-1, 1]) {
    const line: V2[] = [];
    const a = head.wide / 2;
    line.push([s * (a + n * step + 0.02), proud - 0.012]);
    for (let k = n - 1; k >= 0; k--) {
      const [x, z] = [s * (a + k * step), proud - (n - 1 - k) * recess];
      line.push([x, k === n - 1 ? proud - 0.012 : z], [x, z - recess - (k ? 0 : 0.02)]);
    }
    sweep(out, p, runTrack(line, spring - high, false, s < 0 ? 1 : -1, 8), { slot: o.slot, tone: o.tone, seed: o.seed + 60 + s, start: 'return', end: 'flat' });
  }
}

/** A shaft in each nook, on its own base, under its own capital. */
function nookShafts(out: Parts, head: Head, n: number, step: number, recess: number, proud: number, o: FaceWork['o'], spring: number, sill: number): void {
  const q = Math.min(step, recess) * 0.74;
  const r = q * 0.36;
  const capital = o.impost ? clamp(step * 0.85, 0.14, 0.5) : 0;
  const top = spring - capital;
  for (let k = 1; k < n; k++) {
    for (const s of [-1, 1]) {
      const at: V3 = [s * (head.wide / 2 + k * step + q / 2), sill, proud - (n - 1 - k) * recess - q / 2];
      out.add(shaft({ r, high: top - sill, seed: o.seed + k * 5 + s, slot: o.slot, square: q * 0.98 }), { at });
    }
  }
}

export interface ShaftOptions {
  r: number;
  high: number; // with its base and its capital
  slot?: Slot;
  seed?: number;
  square?: number; // the breadth of the square its base and capital fill (r · 2.9)
  sides?: number;
  drum?: number; // metres to a stone (1.4)
  tone?: Tone;
}

/** A small round shaft, its Attic base on a square plinth and its cushioned bell under a square slab. Its foot is the origin. */
export function shaft(o: ShaftOptions): Parts {
  const out = new Parts();
  const { r } = o;
  const slot = o.slot ?? 'trim';
  const w = o.square ?? r * 2.9;
  const seed = o.seed ?? 1;
  const n = o.sides ?? 10;
  const [plinth, base] = [w * 0.42, r * 1.0];
  const [bell, slab] = [r * 2.3, r * 0.62];
  block(out, [0, -0.04, 0], [w, plinth + 0.04, w], { slot, seed, bevel: 0.01, skip: ['-y'], tone: o.tone });
  const turned = (p: Profile, y: number): void => sweep(out, p, ringTrack(r * 0.98, y, n + 2), { slot, seed: seed + 1, tone: o.tone, wall: false, stones: undefined });
  const k = (w / 2 - r) * 0.94;
  turned(pen(0, 0, 4).to(k * 0.9, 0).roll(k * 0.75, base * 0.42, base * 0.2, 5).to(k * 0.5, base * 0.46).scotia(k * 0.38, base * 0.72, base * 0.08).roll(0.0, base, base * 0.12, 5).done(), plinth);
  const from = plinth + base * 0.92;
  const to = o.high - slab - bell;
  sweep(out, rod(r, n), freeTrack([[0, from, 0], [0, to + r * 0.2, 0]], [0, 0, 1]), { slot, seed: seed + 2, stones: o.drum ?? 1.4, tone: o.tone });
  // The capital: a ring at its neck, a bell that swells from the round to the square.
  turned(pen(0, 0, 4).roll(0, r * 0.34, r * 0.2, 5).done(), to);
  bellOf(out, slot, r, w / 2, to + r * 0.3, bell - r * 0.3, seed, o.tone);
  block(out, [0, o.high - slab, 0], [w * 1.04, slab, w * 1.04], { slot, seed: seed + 4, bevel: Math.min(0.02, slab * 0.25), tone: o.tone });
  return out;
}

/** From a round neck to a square head, by a swelling line: the block capital every mason could cut. */
export function bellOf(out: Parts, slot: Slot, r: number, half: number, y: number, high: number, seed: number, tone?: Tone): void {
  const n = 24;
  const rows = 6;
  const rings: V3[][] = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const swell = Math.sin((t * Math.PI) / 2); // quick at the foot, upright at the head
    const ring: V3[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const sq = half / Math.max(Math.abs(c), Math.abs(s));
      const m = lerp(r, Math.min(sq, half * 1.38), swell * 0.94 * (0.55 + 0.45 * t));
      ring.push([c * m, y + high * t, s * m]);
    }
    rings.push(ring);
  }
  for (let j = 0; j < rows; j++) loft(out, slot, rings[j], rings[j + 1], { closed: true, facing: (p) => [p[0], -0.2, p[2]], tone, shade: (p) => lerp(0.7, 1, (p[1] - y) / high) * lerp(1, 0.94, noise2(p[0] * 9, p[2] * 9, seed)) });
}

/** A whole opening through a wall. */
export function opening(o: OpeningOptions): Opening {
  if (o.head.kind === 'broken') return breach(o);
  if (o.head.kind === 'slab') return trilith(o);
  const out = new Parts();
  const slot = o.slot ?? 'trim';
  const seed = o.seed ?? 1;
  const check = o.rebate ?? 0.07;
  const { head, thick } = o;
  const face = faceWork({ out, head, check, o: { ...o, slot, seed } });
  const splay = o.splay ?? 0;
  const back = o.back === undefined ? { orders: 1, arris: 'square' as const, step: Math.min(0.24, o.step ?? 0.24), recess: 0.16, voussoir: o.voussoir, course: o.course } : o.back;
  let end = -thick;
  let backWide = 0;
  if (back) {
    const behind = new Parts();
    const w = faceWork({ out: behind, head: widen(head, check + splay), check: 0, o: { ...back, legs: o.legs, slot, seed: seed + 400, tone: o.tone } });
    out.add(behind, { at: [0, 0, -thick], yaw: Math.PI });
    end = -thick + w.deep;
    backWide = w.wide;
  }
  const from = -face.deep;
  if (from - end > 0.01) {
    // The passage: its own wall between the two faces.
    const line = (by: number): V2[] => (o.legs === false ? archLine(widen(head, by), 0, 8) : headLine(widen(head, by), 0, 8, 0.04));
    const [a, b] = [line(check), line(check + splay)];
    const mid = springOf(head);
    loft(out, o.inner ?? 'wall', a.map((p): V3 => [p[0], p[1], from + 0.012]), b.map((p): V3 => [p[0], p[1], end - 0.012]), {
      facing: (p) => [-p[0], mid * 0.6 - p[1], 0], across: Math.max(1, Math.round((from - end) / 0.8)), shade: (p) => lerp(1, 0.86, clamp((p[1] - mid) / Math.max(0.3, head.high - mid))), tone: o.tone, swap: true,
    });
  }
  if (o.tympanum) tympanum(out, head, face.deep, slot, seed, o.tone);
  if (o.threshold !== null) threshold(out, o, slot, seed);
  if (o.steps) {
    const [tread, rise] = [o.tread ?? 0.32, 0.17];
    const w = head.wide + 2 * (o.orders ?? 1) * (o.step ?? 0.26);
    for (let i = 0; i < o.steps; i++) {
      const y = (head.sill ?? 0) - (i + 1) * rise;
      wornStone(out, slot, [-w / 2 - 0.12 - i * 0.1, w / 2 + 0.12 + i * 0.1], [0.02 + i * tread, 0.06 + (i + 1) * tread], y - 0.02, rise + 0.02, 0.018, seed + 300 + i, o.tone);
    }
  }
  const rim = (o.orders ?? 1) * (o.step ?? 0.26) - 0.03;
  return {
    parts: out,
    front: headLine(head, rim, 8, o.foot ?? 0.5),
    back: headLine(widen(head, check + splay), back ? backWide - 0.03 : 0, 8, o.foot ?? 0.5),
    door: from - 0.01,
    spring: springOf(head),
  };
}

/** The arch filled in: one slab carved flat, its lintel under it, set back to the innermost order's middle. */
function tympanum(out: Parts, head: Head, deep: number, slot: Slot, seed: number, tone?: Tone): void {
  const spring = springOf(head);
  const z = -deep + 0.1;
  const line = archLine(head, 0.02, 12).map((p): V3 => [p[0], p[1], z]);
  out.sheet(slot).face(line, [0, 0, 1], tone, 0.82);
  out.sheet(slot).face(line.map((p): V3 => [p[0], p[1], -deep - 0.05]), [0, 0, -1], tone, 0.7);
  const tall = clamp(head.wide * 0.16, 0.22, 0.7);
  block(out, [0, spring - tall * 0.35, (z - deep - 0.05) / 2 + 0.02], [head.wide + 0.1, tall, z + deep + 0.12], { slot, seed: seed + 41, tone, bevel: 0.02 });
}

/** The stone one steps on, hollowed in its middle by feet, from the front face to the back. */
function threshold(out: Parts, o: OpeningOptions, slot: Slot, seed: number): void {
  const w = o.head.wide + 0.24;
  const sill = o.head.sill ?? 0;
  const worn = o.threshold === 'flat' ? 0 : clamp(0.012 + o.head.wide * 0.006, 0.012, 0.035);
  const n = Math.max(1, Math.round((o.thick + 0.12) / 0.75));
  const deep = (o.thick + 0.12) / n;
  for (let i = 0; i < n; i++) wornStone(out, slot, [-w / 2, w / 2], [0.06 - (i + 1) * deep + 0.004, 0.06 - i * deep - 0.004], sill - 0.16, 0.16 + 0.012, worn, seed + 200 + i, o.tone);
}

/** A slab trodden hollow: x from..to, z from..to, its foot at `y`, `high` thick, `worn` metres gone from its middle. */
export function wornStone(out: Parts, slot: Slot, [x0, x1]: V2, [z0, z1]: V2, y: number, high: number, worn: number, seed: number, tone?: Tone): void {
  const r = stream(seed * 5 + 2);
  const sheet = out.sheet(slot);
  const t = dim(tone ?? [1, 1, 1], 0.93 + r() * 0.14);
  const nose = 0.022;
  const nx = clamp(Math.round((x1 - x0) / 0.3), 2, 14);
  const [cx, broad] = [(x0 + x1) / 2 + (r() - 0.5) * 0.2, Math.min(1.1, (x1 - x0) * 0.42)];
  const dip = (x: number): number => worn * Math.exp(-(((x - cx) / broad) ** 2) * 2.4);
  // Across, from its back edge at the foot over the head to its front edge.
  const line: readonly (readonly [number, number, number, number, number])[] = [ // y off the head, z, ny, nz, how much of the wear it takes
    [-high, z0, 0, -1, 0], [-nose * 0.5, z0, 0, -1, 1], [-nose * 0.5, z0, 0.6, -0.8, 1], [0, z0 + nose * 0.6, 1, 0, 1], [0, (z0 + z1) / 2, 1, 0, 1], [0, z1 - nose, 1, 0, 1.12], [-nose * 0.35, z1 - nose * 0.3, 0.7, 0.7, 1.35], [-nose, z1, 0, 1, 1.35], [-high, z1, 0, 1, 0],
  ];
  const ids: number[][] = [];
  const off: V2 = [r() * 4, r() * 4];
  let run = 0;
  line.forEach(([dy, z, ny, nz, k], j) => {
    if (j) run += Math.hypot(dy - line[j - 1][0], z - line[j - 1][1]);
    ids.push([...Array(nx + 1).keys()].map((i) => {
      const x = lerp(x0, x1, i / nx);
      const d = dip(x) * k;
      return sheet.corner([x, y + high + dy - d, z], [0, ny, nz], x + off[0], run + off[1], t, dy <= -high ? 0.72 : lerp(1, 1.12, d / Math.max(0.001, worn)));
    }));
  });
  for (let j = 0; j + 1 < ids.length; j++) if (j !== 1) for (let i = 0; i < nx; i++) sheet.quad(ids[j][i], ids[j][i + 1], ids[j + 1][i + 1], ids[j + 1][i]);
  for (let i = 0; i < nx; i++) sheet.quad(ids[1][i], ids[1][i + 1], ids[3][i + 1], ids[3][i]);
  for (const [x, n] of [[x0, -1], [x1, 1]] as const) {
    const d = dip(x);
    sheet.face(line.filter((_, j) => j !== 2).map(([dy, z, , , k]): V3 => [x, y + high + dy - d * k, z]), [n, 0, 0], t, 0.9, off);
  }
}

/** Two uprights and a stone across them: how men, or what was before them, made a door before the arch. */
function trilith(o: OpeningOptions): Opening {
  const out = new Parts();
  const slot = o.slot ?? 'trim';
  const seed = o.seed ?? 1;
  const { head, thick } = o;
  const [a, sill, top] = [head.wide / 2, head.sill ?? 0, (head.sill ?? 0) + head.high];
  const w = o.step ?? Math.max(0.45, head.wide * 0.3);
  const lean = head.lean ?? head.wide * 0.06;
  const tall = Math.max(0.5, head.wide * 0.3);
  const [f, b] = [0.16, -thick - 0.16];
  for (const s of [-1, 1]) {
    const c: V3[] = [];
    for (let i = 0; i < 8; i++) {
      const [far, up, front] = [(i & 1) === (s > 0 ? 1 : 0), !!(i & 2), !!(i & 4)];
      const x = a - (up ? lean / 2 : 0);
      c.push([s * (far ? a + w : x), up ? top : sill - 0.1, front ? f : b]);
    }
    stone(out, c, { slot, seed: seed + s, bevel: 0.05, rough: 0.035, tone: o.tone, skip: ['-y'] });
  }
  const c: V3[] = [];
  for (let i = 0; i < 8; i++) c.push([(i & 1 ? 1 : -1) * (a + w * 1.18), top + (i & 2 ? tall * (i & 1 ? 1.08 : 0.94) : 0), i & 4 ? f + 0.09 : b - 0.09]);
  stone(out, c, { slot, seed: seed + 9, bevel: 0.06, rough: 0.04, tone: o.tone });
  if (o.threshold !== null) threshold(out, o, slot, seed);
  const hole: V2[] = [[-a - w * 0.5, sill - 0.5], [-a - w * 0.5, top + tall * 0.5], [a + w * 0.5, top + tall * 0.5], [a + w * 0.5, sill - 0.5]];
  return { parts: out, front: hole, back: hole, door: -thick * 0.5, spring: top };
}

/** A hole broken through: the ends of the courses standing in it, the rubble between them, and what fell. */
function breach(o: OpeningOptions): Opening {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const { head, thick } = o;
  const front = headLine({ ...head, seed }, 0, 8, 0.05);
  const back = headLine({ ...head, seed: seed + 1 }, 0.04, 8, 0.05);
  const r = stream(seed * 3);
  const face = 0.24; // how thick the wall's dressed skins are
  const wave = (line: readonly V2[], z: number, grow: number, k: number): V3[] => line.map((p, i): V3 => {
    const q = (noise2(i * 0.83, k * 3.1, seed + 11) - 0.5) * 0.24 + grow;
    const l = Math.hypot(p[0], p[1] - head.high * 0.45) || 1;
    return i === 0 || i === line.length - 1 ? [p[0], p[1], z] : [p[0] + (p[0] / l) * q, p[1] + ((p[1] - head.high * 0.45) / l) * q, z];
  });
  const mid: V3 = [0, head.high * 0.45, 0];
  const facing = (p: V3): V3 => [mid[0] - p[0], mid[1] - p[1], 0];
  const rings = [
    front.map((p): V3 => [p[0], p[1], 0]), wave(front, -face, 0, 1), wave(front, -face - 0.02, 0.1, 2), wave(front, -thick * 0.5, 0.17, 3), wave(back, -thick + face + 0.02, 0.1, 4), wave(back, -thick + face, 0, 5), back.map((p): V3 => [p[0], p[1], -thick]),
  ];
  for (let i = 0; i + 1 < rings.length; i++) {
    const skin = i === 0 || i === rings.length - 2;
    loft(out, skin ? 'wall' : 'core', rings[i], rings[i + 1], { facing, flat: true, tone: dim(o.tone ?? [1, 1, 1], skin ? 0.9 : 0.72), swap: true });
  }
  // Stones of the core, and of the courses, that still hold.
  for (let i = 1; i < front.length - 1; i++) {
    const k = r();
    if (k > 0.72) continue;
    const p = front[i];
    const z = -face - r() * Math.max(0.05, thick - face * 2);
    const s = 0.16 + r() * 0.2;
    const l = Math.hypot(p[0], p[1] - mid[1]) || 1;
    lump(out, [p[0] + (p[0] / l) * 0.1, p[1] + ((p[1] - mid[1]) / l) * 0.1 - s / 2, z], [s, s * 0.8, s], seed * 50 + i, { slot: 'core' });
  }
  for (let i = 0; i < 9 + head.wide * 3; i++) {
    const s = 0.09 + r() ** 2 * 0.3;
    const at: V3 = [(r() - 0.5) * head.wide * 1.7, -0.02, lerp(0.9, -thick - 0.9, r())];
    if (Math.abs(at[0]) < head.wide * 0.26 && s > 0.16) continue; // (one can still walk through)
    if (at[2] < 0.05 && at[2] > -thick - 0.05 && Math.abs(at[0]) > head.wide * 0.5) continue;
    lump(out, at, [s * 1.3, s, s * 1.1], seed * 90 + i, { slot: r() > 0.5 ? 'core' : 'trim' });
  }
  if (o.threshold !== null && (head.sill ?? 0) > 0.05) {
    out.sheet('core').face(([[front[0][0], head.sill!, 0], [front[front.length - 1][0], head.sill!, 0], [back[back.length - 1][0], head.sill!, -thick], [back[0][0], head.sill!, -thick]] as V3[]), [0, 1, 0]);
  }
  return { parts: out, front, back, door: -thick / 2, spring: head.high * 0.6 };
}

