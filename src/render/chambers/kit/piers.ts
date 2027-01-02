/**
 * What stands up and carries: piers of drums with their entasis, squared and coursed, clustered with shafts, fluted, five-lobed, twisted, of brick, of blocks no crane would lift, of one
 * piece; each on its base and under its plain capital (the richly carved ones are models). Its foot is the origin. `part` leaves what would stand in the wall: a half one
 * against a wall whose face is z = 0, a quarter one in the corner of two walls at x = 0 and z = 0, the room being on the greater side of both.
 */

import { bellOf } from './openings';
import { clamp, dim, lerp, noise2, Parts, PLAIN, stream, type Slot, type Tone, type V2, type V3 } from './mesh';
import { bar, moulding, pen, rod, scaled, type Knot, type Profile } from './profile';
import { block, lump, stone } from './stone';
import { corbel } from './vaults';
import { freeTrack, ringTrack, runTrack, sweep, type SweepOptions } from './sweep';

export type PierForm = 'round' | 'square' | 'stepped' | 'octagon' | 'cluster' | 'fluted' | 'fivefold' | 'twisted' | 'cyclopean' | 'brick' | 'stems' | 'basalt' | 'onepiece';
export type Base = 'attic' | 'chamfer' | 'gothic' | 'slab';
export type Capital = 'cushion' | 'bell' | 'doric' | 'slab' | 'corbelled' | 'bud';

export interface PierOptions {
  form: PierForm;
  r: number; // half the breadth of its shaft at the foot
  deep?: number; // of a stepped one: half its breadth along z (r)
  steps?: number; // ...how often its corners step back (2): one fewer than the orders of the arches it bears
  step?: V2; // ...and how far each time, along x and along z (a quarter of its breadth)
  high: number; // in all, base and capital with it
  base?: Base | null;
  capital?: Capital | null;
  drum?: number; // metres to a course (about its breadth, 0.45 to 1.6)
  entasis?: number; // how much thinner it is at the head (0.1 for a round one)
  shafts?: number; // of a clustered one (8)
  turns?: number; // of a twisted one, in all (high / r / 9)
  broken?: number; // it ends, torn, at so many metres
  part?: 'whole' | 'half' | 'quarter';
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

/** The outline of a clustered pier: `n` shafts about a core, each more than a half round, a cut between each two. */
export function clusterLine(r: number, n: number, rs: number, core: number, from = 0): Profile {
  const knots: Knot[] = [];
  const m = n > 6 ? 5 : 7;
  for (let i = 0; i < n; i++) {
    const a = from + (i / n) * Math.PI * 2;
    const k = i % 2 && n >= 8 ? 0.78 : 1; // every other one slighter, as at Salisbury
    const [c, q] = [(r - rs * k) * Math.cos(a), (r - rs * k) * Math.sin(a)];
    for (let j = 0; j <= m; j++) {
      const b = a + lerp(-1, 1, j / m) * 1.9;
      knots.push({ x: c + Math.cos(b) * rs * k, y: q + Math.sin(b) * rs * k, soft: j > 0 && j < m });
    }
    const b = a + Math.PI / n;
    knots.push({ x: Math.cos(b) * core, y: Math.sin(b) * core, soft: false });
  }
  return { closed: true, knots };
}

/** A round with `n` hollows cut up it, meeting in arrises. */
export function flutedLine(r: number, n = 18): Profile {
  const knots: Knot[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < 4; j++) {
      const a = ((i + j / 4) / n) * Math.PI * 2;
      const k = r * (1 - Math.sin((j / 4) * Math.PI) * (1.7 / n));
      knots.push({ x: Math.cos(a) * k, y: Math.sin(a) * k, soft: j > 0 });
    }
  }
  return { closed: true, knots };
}

const sided = (r: number, n: number, from: number): Profile => ({ closed: true, knots: [...Array(n).keys()].map((i) => ({ x: Math.cos(from + (i / n) * Math.PI * 2) * r, y: Math.sin(from + (i / n) * Math.PI * 2) * r, soft: false })) });

export function pier(o: PierOptions): Parts {
  const out = new Parts();
  const { form, r, high } = o;
  const seed = o.seed ?? 1;
  const slot = o.slot ?? (form === 'brick' ? 'brick' : 'trim');
  const top = o.broken ?? high;
  const whole = o.broken === undefined;
  const PLAINEST: ReadonlySet<PierForm> = new Set<PierForm>(['cyclopean', 'basalt', 'onepiece', 'brick']);
  const base = o.base === undefined ? (PLAINEST.has(form) ? null : form === 'cluster' || form === 'octagon' ? 'gothic' : form === 'square' ? 'chamfer' : form === 'stems' ? 'slab' : 'attic') : o.base;
  const capital = o.capital === undefined ? (PLAINEST.has(form) ? (form === 'brick' ? 'corbelled' : null) : form === 'cluster' || form === 'octagon' ? 'bell' : form === 'fluted' ? 'doric' : form === 'square' ? 'slab' : form === 'stems' ? 'bud' : 'cushion') : o.capital;
  if (form === 'cyclopean') cyclopean(out, o, slot, seed, top);
  else if (form === 'stepped') stepped(out, o, slot, seed, top);
  else if (form === 'basalt') basalt(out, o, slot, seed, top);
  else {
    const y0 = base ? baseOf(out, base, r, form, slot, seed, o.tone) : -0.05;
    const y1 = whole ? high - (capital ? capitalOf(out, capital, r * (1 - (o.entasis ?? entasisOf(form))), high, form, slot, seed, o.tone) : 0) : top;
    shaftOf(out, o, slot, seed, y0, y1, whole);
  }
  if (o.part === 'half') out.cull((p) => p[2] < -0.03);
  if (o.part === 'quarter') out.cull((p) => p[2] < -0.03).cull((p) => p[0] < -0.03);
  return out;
}

const entasisOf = (f: PierForm): number => (f === 'round' || f === 'fluted' ? 0.1 : f === 'onepiece' ? 0 : f === 'stems' ? 0.14 : 0);

function shaftOf(out: Parts, o: PierOptions, slot: Slot, seed: number, y0: number, y1: number, whole: boolean): void {
  const { form, r, high } = o;
  const long = y1 - y0;
  const drum = o.drum ?? clamp(r * 1.7, 0.42, 1.6);
  const thin = o.entasis ?? entasisOf(form);
  const slim = (s: number): number => 1 - thin * (s / Math.max(1e-6, high - y0)) ** 1.7;
  const line = freeTrack([[0, y0, 0], [0, y1, 0]], [0, 0, 1]);
  const c: SweepOptions = { slot, seed: seed + 2, tone: o.tone, stones: drum, proud: Math.min(0.006, r * 0.012), joint: 0.006, deep: 0.01, size: thin ? slim : undefined, step: thin ? 1.2 : 2.4, end: whole ? 'open' : 'broken' };
  switch (form) {
    case 'round': return sweep(out, rod(r, r > 0.9 ? 24 : r > 0.35 ? 18 : 14), line, c);
    case 'octagon': return sweep(out, sided(r * 1.06, 8, Math.PI / 8), line, c);
    case 'fluted': return sweep(out, flutedLine(r, r > 0.8 ? 20 : 16), line, c);
    case 'cluster': {
      const n = o.shafts ?? 8;
      const rs = n >= 8 ? r * 0.27 : r * 0.4;
      return sweep(out, clusterLine(r, n, rs, n >= 8 ? r * 0.7 : r * 0.62), line, c);
    }
    case 'fivefold': return sweep(out, clusterLine(r, 5, r * 0.42, r * 0.5, Math.PI / 2), line, { ...c, stones: undefined, step: 1.6 });
    case 'twisted': {
      const turns = o.turns ?? high / r / 9;
      return sweep(out, clusterLine(r, 4, r * 0.46, r * 0.6), line, { ...c, stones: undefined, step: Math.max(0.1, (high / turns) * 0.06), turn: (s) => (s / high) * turns * Math.PI * 2 });
    }
    case 'stems': {
      // A sheaf of stems bound together: it swells at once from its foot, and thins to the neck.
      return sweep(out, clusterLine(r, 8, r * 0.36, r * 0.74), line, { ...c, size: (s) => (0.78 + 0.22 * Math.sin(clamp(s / (high * 0.14)) * Math.PI * 0.5)) * slim(s), step: high * 0.035 });
    }
    case 'onepiece': {
      // Cut in one piece with what it stands on and what it bears: no joint, its foot and its head flowing out.
      const flare = (s: number): number => 1 + 0.75 * Math.exp(-s / (r * 0.9)) + 0.9 * Math.exp(-(long - s) / (r * 1.1));
      return sweep(out, rod(r, 24), line, { ...c, stones: undefined, step: Math.max(0.12, r * 0.4), size: flare });
    }
    default: return sweep(out, bar(r * 2, r * 2, form === 'brick' ? 0 : clamp(r * 0.16, 0.02, 0.14)), line, { ...c, stones: form === 'brick' ? undefined : drum });
  }
}

/** What a shaft stands on. Gives back how high it comes. */
function baseOf(out: Parts, kind: Base, r: number, form: PierForm, slot: Slot, seed: number, tone?: Tone): number {
  const turned = (p: Profile, y: number, at = r * 0.97, n = 20): void => sweep(out, p, ringTrack(at, y, n), { slot, seed: seed + 11, tone, wall: false });
  const square = form === 'square';
  const k = clamp(r, 0.16, 1.1); // (a giant's base does not grow as he does)
  if (kind === 'slab') {
    sweep(out, pen(0, 0, 4).to(k * 0.34, 0).ovolo(k * 0.26, k * 0.34).to(-k * 0.4, k * 0.34).done(), ringTrack(r, -0.03, 20), { slot, seed, tone, wall: false });
    return k * 0.28;
  }
  if (kind === 'chamfer') {
    const [w, a, b] = [r * 2 + k * 0.5, k * 0.5, k * 0.24];
    block(out, [0, -0.05, 0], [w, a + 0.05, w], { slot, seed, tone, bevel: 0.015, skip: ['-y'] });
    const c: V3[] = [];
    for (let i = 0; i < 8; i++) c.push([(i & 1 ? 1 : -1) * (i & 2 ? r + 0.01 : w / 2 - 0.02), a + (i & 2 ? b : 0), (i & 4 ? 1 : -1) * (i & 2 ? r + 0.01 : w / 2 - 0.02)]);
    stone(out, c, { slot, seed: seed + 1, tone, bevel: 0.01, rough: 0.002, skip: ['-y'] });
    return a + b * 0.8;
  }
  if (kind === 'gothic') {
    // Two eight-sided stages and the water-holding mouldings over them.
    const [w1, w2] = [r * 1.04 + k * 0.5, r * 1.04 + k * 0.34];
    const [h1, h2] = [k * 0.42, k * 0.95];
    sweep(out, pen(-0.1, 0).to(0, 0).to(0, h1).to(-(w1 - w2), h1 + (w1 - w2) * 1.1).to(-(w1 - w2), h2).to(-(w1 - w2) - 0.02, h2 + 0.02).to(-w1 * 0.5, h2 + 0.02).done(), ringTrack(w1, -0.05, 8, [0, 0], 20, Math.PI / 8), { slot, seed, tone, wall: false });
    turned(pen(-r * 0.3, 0, 4).to(k * 0.24, 0).roll(k * 0.2, k * 0.16, k * 0.07, 6).scotia(k * 0.09, k * 0.24, k * 0.06).roll(k * 0.04, k * 0.38, k * 0.05, 6).to(-r * 0.35, k * 0.42).done(), h2 - 0.03);
    return h2 + k * 0.34;
  }
  const w = (r + k * 0.42) * 2;
  const plinth = k * 0.34;
  block(out, [0, -0.05, 0], [w, plinth + 0.05, w], { slot, seed, tone, bevel: 0.015, skip: ['-y'] });
  if (square) return plinth;
  turned(pen(-r * 0.3, 0, 4).to(k * 0.28, 0).roll(k * 0.26, k * 0.24, k * 0.1, 7).to(k * 0.17, k * 0.24).to(k * 0.17, k * 0.28).scotia(k * 0.1, k * 0.42, k * 0.05).to(k * 0.1, k * 0.45).roll(k * 0.06, k * 0.59, k * 0.06, 6).to(0, k * 0.62).cove(-r * 0.06, k * 0.8).to(-r * 0.3, k * 0.8).done(), plinth - 0.005);
  // A leaf of plain stone at each corner of its plinth: the spur the Normans left there.
  const at = (r + k * 0.28) * 0.76;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(out, [sx * at, plinth - 0.01, sz * at], [k * 0.26, k * 0.13, k * 0.26], { slot, seed: seed + sx + sz * 3, tone, bevel: k * 0.05, skip: ['-y'] });
  return plinth + k * 0.7;
}

/** What it bears with; its head is at `high`. Gives back how much of the height it takes. */
function capitalOf(out: Parts, kind: Capital, r: number, high: number, form: PierForm, slot: Slot, seed: number, tone?: Tone): number {
  const k = clamp(r, 0.16, 1.2);
  const turned = (p: Profile, y: number, at = r * 0.98, n = 20): void => sweep(out, p, ringTrack(at, y, n), { slot, seed: seed + 21, tone, wall: false });
  const neck = (y: number): void => turned(pen(-r * 0.4, 0, 4).to(0, 0).roll(0, k * 0.15, k * 0.075, 6).to(-r * 0.4, k * 0.17).done(), y);
  const abacus = (half: number, tall: number): void => {
    const c: V3[] = [];
    for (let i = 0; i < 8; i++) c.push([(i & 1 ? 1 : -1) * (half - (i & 2 ? 0 : tall * 0.4)), high - tall + (i & 2 ? tall * 0.42 : 0), (i & 4 ? 1 : -1) * (half - (i & 2 ? 0 : tall * 0.4))]);
    stone(out, c, { slot, seed: seed + 31, tone, bevel: 0.01, rough: 0.002 });
    block(out, [0, high - tall * 0.6, 0], [half * 2, tall * 0.6, half * 2], { slot, seed: seed + 32, tone, bevel: Math.min(0.02, tall * 0.1), rough: 0.002 });
  };
  if (kind === 'cushion') {
    const [slab, bell] = [k * 0.42, k * 1.15];
    abacus(r + k * 0.34, slab);
    bellOf(out, slot, r * 0.96, r + k * 0.16, high - slab - bell, bell, seed + 5, tone);
    neck(high - slab - bell - k * 0.13);
    return slab + bell + k * 0.05;
  }
  if (kind === 'bell') {
    // Rings of mouldings, each wider than the one beneath: a capital cut with the line and the gouge alone.
    const t = k * 1.25;
    turned(
      pen(-r * 0.45, 0, 4).to(0, 0).roll(0, k * 0.14, k * 0.07, 6).to(-k * 0.02, k * 0.16).cove(k * 0.24, k * 0.68).roll(k * 0.25, k * 0.84, k * 0.08, 6).to(k * 0.2, k * 0.86).scotia(k * 0.26, k * 0.95, k * 0.05)
        .roll(k * 0.34, t, k * 0.13, 7).to(-r * 0.5, t).done(),
      high - t, r, form === 'octagon' ? 24 : 24,
    );
    return t - 0.02;
  }
  if (kind === 'doric') {
    const [slab, e] = [k * 0.42, k * 0.44];
    block(out, [0, high - slab, 0], [(r + k * 0.5) * 2, slab, (r + k * 0.5) * 2], { slot, seed: seed + 31, tone, bevel: 0.015, rough: 0.003 });
    turned(pen(-r * 0.4, -k * 0.16, 5).to(0, -k * 0.16).to(0, -k * 0.13).to(0.0, 0).to(k * 0.05, 0).to(k * 0.05, k * 0.04).ovolo(k * 0.46, e).to(-r * 0.4, e).done(), high - slab - e);
    return slab + e;
  }
  if (kind === 'bud') {
    // A flower not yet open: a swelling bound at its neck by five cords, and a small block that bears.
    const [slab, b] = [k * 0.5, k * 2.1];
    block(out, [0, high - slab, 0], [r * 1.7, slab, r * 1.7], { slot, seed: seed + 31, tone, bevel: 0.015 });
    const y = high - slab - b;
    sweep(out, clusterLine(r * 1.16, 8, r * 0.42, r * 0.86), freeTrack([[0, y, 0], [0, high - slab + 0.01, 0]], [0, 0, 1]), { slot, seed: seed + 23, tone, step: b / 8, size: (_, t) => 0.86 + 0.22 * Math.sin(Math.min(1, t * 2.6) * Math.PI * 0.5) - 0.34 * t ** 1.6, end: 'flat' });
    for (let i = 0; i < 4; i++) turned(pen(-r * 0.4, 0, 3).to(0, 0).roll(0, k * 0.085, k * 0.05, 5).to(-r * 0.4, k * 0.085).done(), y - k * 0.4 + i * k * 0.1);
    return slab + b - 0.01;
  }
  if (kind === 'corbelled') {
    // Brick courses standing out one over another, and a stone on them.
    const c = 0.075;
    const own: Slot = slot;
    for (let i = 0; i < 3; i++) block(out, [0, high - 0.16 - c * (3 - i), 0], [r * 2 + 0.06 * (i + 1), c, r * 2 + 0.06 * (i + 1)], { slot: own, seed: seed + 40 + i, tone, bevel: 0.006, rough: 0.002 });
    block(out, [0, high - 0.16, 0], [r * 2 + 0.24, 0.16, r * 2 + 0.24], { slot: 'trim', seed: seed + 45, tone, bevel: 0.015 });
    return 0.16 + c * 3;
  }
  const tall = k * 0.5;
  abacus(r + k * 0.3, tall);
  return tall * 0.96;
}

/** The outline of a pier whose corners step back `n` times, as (x, z) round it from +x toward +z. */
export function steppedLine(r: number, deep: number, [sx, sz]: V2, n: number): V2[] {
  const corner: V2[] = [[r, deep - n * sz]];
  for (let k = 1; k <= n; k++) corner.push([r - k * sx, deep - (n - k + 1) * sz], [r - k * sx, deep - (n - k) * sz]);
  const back = [...corner].reverse();
  return [...corner, ...back.map(([x, z]): V2 => [-x, z]), ...corner.map(([x, z]): V2 => [-x, -z]), ...back.map(([x, z]): V2 => [x, -z])];
}

/** The great churches' pier before they had clustered shafts: a step for each order of the arches, one moulding about all of them at its foot and another at its head. */
function stepped(out: Parts, o: PierOptions, slot: Slot, seed: number, top: number): void {
  const deep = o.deep ?? o.r;
  const n = o.steps ?? 2;
  const step = o.step ?? [o.r / (n + 2), deep / (n + 2)];
  const line = steppedLine(o.r, deep, step, n);
  const big = clamp(Math.min(o.r, deep) * 1.5, 0.5, Math.min(1.5, (Math.min(...step) * 0.9) / 0.13)); // (two mouldings have to meet in a nook)
  const c = Math.min(...step) * 0.16;
  const run = 2 * n + 1; // points to a corner; every other one, beginning with the first, is an arris
  const knots = line.flatMap(([x, y], i): Knot[] => {
    if ((i % run) % 2) return [{ x, y, soft: false }];
    const [before, after] = [line[(i + line.length - 1) % line.length], line[(i + 1) % line.length]];
    const toward = ([a, b]: V2): Knot => ({ x: x + Math.sign(Math.round((a - x) * 1e6)) * c, y: y + Math.sign(Math.round((b - y) * 1e6)) * c, soft: false });
    return [toward(before), toward(after)];
  });
  const whole = o.broken === undefined;
  const capital = o.capital === null ? null : scaled(moulding('impost'), big);
  const y1 = whole && capital ? o.high - 0.27 * big : top;
  sweep(out, { closed: true, knots }, freeTrack([[0, -0.05, 0], [0, y1 + (whole && capital ? 0.02 : 0), 0]], [0, 0, 1]), { slot, seed: seed + 2, tone: o.tone, stones: o.drum ?? 0.62, joint: 0.006, deep: 0.01, proud: 0.004, step: 2.4, end: whole ? 'open' : 'broken' });
  if (o.base !== null) sweep(out, scaled(moulding('base'), big), runTrack(line, -0.03, true, -1), { slot, seed: seed + 11, tone: o.tone, stones: 1.1 });
  if (!whole || !capital) return;
  sweep(out, capital, runTrack(line, y1, true, -1), { slot, seed: seed + 12, tone: o.tone, stones: 1.1 });
  out.sheet(slot).face(line.map(([x, z]): V3 => [x, o.high, z]), [0, 1, 0], o.tone);
}

/** Two or three huge stones to a course, and no course like another. */
function cyclopean(out: Parts, o: PierOptions, slot: Slot, seed: number, top: number): void {
  const { r } = o;
  const g = stream(seed * 23);
  let y = -0.1;
  for (let i = 0; y < top - 0.01; i++) {
    let h = clamp(r * (0.7 + g() * 0.9), 0.5, 2.4);
    if (top - y - h < r * 0.45) h = top - y;
    const w = r * 2 * (1 + (g() - 0.5) * 0.05);
    const cut = (g() - 0.5) * r * 0.9;
    const along = i % 2 === 0;
    for (const s of g() < 0.22 ? [0] : [-1, 1]) {
      const [a, b] = s === 0 ? [-w / 2, w / 2] : s < 0 ? [-w / 2, cut] : [cut, w / 2];
      const size: V3 = along ? [b - a - 0.006, h - 0.006, w] : [w, h - 0.006, b - a - 0.006];
      const last = o.broken !== undefined && y + h > top - 0.01;
      const at: V3 = along ? [(a + b) / 2, y, 0] : [0, y, (a + b) / 2];
      if (last && s > 0) lump(out, at, [size[0], h * 0.6, size[2]], seed + i * 9, { slot });
      else block(out, at, size, { slot, seed: seed * 29 + i * 3 + s, tone: o.tone, bevel: clamp(r * 0.07, 0.03, 0.12), rough: clamp(r * 0.03, 0.012, 0.05) });
    }
    y += h;
  }
}

/** A sheaf of six-sided columns as the lava left them, no two of a height where it is broken. */
function basalt(out: Parts, o: PierOptions, slot: Slot, seed: number, top: number): void {
  const a = o.r * 0.4;
  const spots: V3[] = [[0, 0, 0], ...[...Array(6).keys()].map((i): V3 => [Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6) * a * 1.72, 0, Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6) * a * 1.72])];
  spots.forEach((p, i) => {
    const h = o.broken === undefined ? top : top * (0.55 + 0.45 * noise2(i * 7.3, 2, seed));
    sweep(out, sided(a * 0.985, 6, 0), freeTrack([[p[0], -0.05, p[2]], [p[0], h, p[2]]], [0, 0, 1]), { slot, seed: seed * 7 + i, tone: dim(o.tone ?? PLAIN, 0.9 + noise2(i, 4, seed) * 0.2), stones: a * 2.2 + 0.4, joint: 0.01, deep: 0.014, proud: 0.006, end: 'flat' });
  });
}

/** The drums of one that fell, lying as they rolled, along +x from the origin. */
export function fallenDrums(o: { r: number; n: number; seed?: number; slot?: Slot; tone?: Tone; fluted?: boolean }): Parts {
  const out = new Parts();
  const g = stream((o.seed ?? 1) * 41);
  let x = 0;
  for (let i = 0; i < o.n; i++) {
    const own = new Parts();
    const long = o.r * (1.1 + g() * 0.7);
    sweep(own, o.fluted ? flutedLine(o.r, 16) : rod(o.r, 18), freeTrack([[0, 0, -long / 2], [0, 0, long / 2]]), { slot: o.slot ?? 'trim', seed: (o.seed ?? 1) + i, tone: o.tone, start: g() < 0.5 ? 'broken' : 'flat', end: g() < 0.4 ? 'broken' : 'flat' });
    const sunk = o.r * (0.06 + g() * 0.14);
    out.add(own, { at: [x, o.r - sunk, (g() - 0.5) * o.r * 1.6], yaw: Math.PI / 2 + (g() - 0.5) * 1.1, pitch: (g() - 0.5) * 0.12, roll: g() * 6 });
    x += long * (1 + g() * 0.5) + o.r * 0.25;
  }
  return out;
}

/** What a vault comes down on where no pier runs up to it: three shafts bound together, from a corbel in the wall (or from `y0` = 0, the floor) to the capital it springs from at `y1`. The wall's face is z = 0. */
export function respond(o: { y0: number; y1: number; r?: number; corbel?: boolean; slot?: Slot; seed?: number; tone?: Tone }): Parts {
  const out = new Parts();
  const r = o.r ?? 0.24;
  const hung = o.corbel ?? o.y0 > 0.3;
  out.add(pier({ form: 'cluster', shafts: 3, r, high: o.y1 - o.y0, part: 'half', base: hung ? null : 'gothic', slot: o.slot, seed: o.seed, tone: o.tone }), { at: [0, o.y0, 0.01] });
  if (hung) corbel(out, [0, o.y0 + 0.03, 0], { wide: r * 2.5, out: r * 1.5, high: r * 2.6, seed: o.seed, slot: o.slot, tone: o.tone });
  return out;
}
