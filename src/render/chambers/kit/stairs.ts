/**
 * Ways up: straight flights of stone, wood and iron, ramps with ribs for the feet, spirals round a newel with their winding soffit, steps that were cut for something with longer
 * legs, ladders. A flight starts at the origin (the middle of its lowest riser's foot, on the floor) and climbs along +z. A spiral's axis is the origin; its angles are those of the plans: 0
 * toward -z, clockwise seen from above. A rail is laid along `flightLine` or `spiralLine` (rails.ts).
 */

import { clamp, lerp, noise2, Parts, RAD, stream, type Slot, type Tone, type V2, type V3 } from './mesh';
import { wornStone } from './openings';
import { moulding, pen, rod, type Profile } from './profile';
import { beam, block, loft, stone } from './stone';
import { band, type BandKind } from './strange';
import { freeTrack, ringTrack, runTrack, sweep } from './sweep';

export type StairKind = 'stone' | 'timber' | 'iron';
/** What is at one side of a stair: a wall it runs into (nothing is drawn), the steps' own ends, or a string they are housed in. */
export type Side2 = 'wall' | 'open' | 'string';

export interface FlightOptions {
  kind?: StairKind; // ('stone')
  wide: number;
  rise: number; // in all
  long: number; // in plan
  steps?: number; // (so that a riser is about 0.17)
  under?: 'solid' | 'open'; // solid down to the floor it starts from, or a slab over the air ('solid' for stone)
  sides?: readonly [left: Side2, right: Side2]; // as one climbs it ('open', 'open')
  worn?: number; // 0..1 how hollow its treads are (0.6)
  gone?: readonly number[]; // steps that are missing (of wood or iron), counted from 0
  risers?: boolean; // boards behind the treads (true; iron: false)
  slot?: Slot;
  side?: Slot; // its flanks ('wall')
  seed?: number;
  tone?: Tone;
}

export const stepsOf = (rise: number, steps?: number): number => steps ?? Math.max(1, Math.round(rise / 0.17));

/** Steps in a straight space, for a flight and for what is wound into a spiral: x from x0 to x1, z = -s where s is the way climbed, so that one comes at them from +z. */
function steps(out: Parts, x0: number, x1: number, o: { kind: StairKind; n: number; rise: number; long: number; solid: boolean; thick: number; ends: readonly [Side2, Side2]; worn: number; gone: ReadonlySet<number>; risers: boolean; slot: Slot; side: Slot; seed: number; tone?: Tone; cuts: number }): void {
  const [h, t] = [o.rise / o.n, o.long / o.n];
  const r = stream(o.seed * 77);
  const soffit = (s: number): number => (o.rise * s) / o.long - o.thick;
  if (o.kind === 'stone') {
    for (let i = 0; i < o.n; i++) {
      const top = (i + 1) * h;
      wornStone(out, o.slot, [x0, x1], [-(i + 1) * t - 0.04, -i * t + 0.02], top - h - 0.03, h + 0.03 + (r() - 0.5) * 0.004, 0.03 * o.worn * (0.7 + r() * 0.6), o.seed * 11 + i, o.tone);
    }
  } else {
    for (let i = 0; i < o.n; i++) {
      if (o.gone.has(i)) continue;
      const top = (i + 1) * h;
      const [z0, z1] = [-(i + 1) * t - 0.01, -i * t + 0.035];
      if (o.kind === 'timber') {
        wornStone(out, 'board', [x0, x1], [z0, z1], top - 0.036, 0.036, 0.008 * o.worn, o.seed * 11 + i, o.tone);
        if (o.risers) block(out, [(x0 + x1) / 2, top - h - 0.005, -i * t - 0.012], [x1 - x0, h - 0.03, 0.02], { slot: 'board', seed: o.seed * 13 + i, bevel: 0, rough: 0.001, tone: o.tone });
      } else {
        block(out, [(x0 + x1) / 2, top - 0.012, (z0 + z1) / 2], [x1 - x0, 0.012, z1 - z0], { slot: 'iron', seed: o.seed + i, bevel: 0.003, rough: 0, tone: o.tone, vary: 0.05 });
        for (const z of [z1 - 0.012, z0 + 0.012]) block(out, [(x0 + x1) / 2, top - 0.05, z], [x1 - x0, 0.04, 0.01], { slot: 'iron', seed: o.seed + i, bevel: 0, rough: 0, tone: o.tone, vary: 0.05 });
        const ribs = Math.max(3, Math.round((x1 - x0) / 0.12));
        for (let k = 1; k < ribs; k++) block(out, [lerp(x0, x1, k / ribs), top - 0.002, (z0 + z1) / 2], [0.012, 0.007, (z1 - z0) * 0.8], { slot: 'iron', seed: i, bevel: 0.002, rough: 0, skip: ['-y'], tone: o.tone, vary: 0.05 });
      }
    }
  }
  if (o.kind !== 'stone') return;
  // The flanks, from the steps' ends down to the floor or to the soffit, and the soffit itself.
  const sheet = out.sheet(o.side);
  ([[x0, -1, o.ends[0]], [x1, 1, o.ends[1]]] as const).forEach(([x, n, end]) => {
    if (end === 'wall') return;
    const q = x - n * 0.004;
    for (let i = 0; i < o.n; i++) {
      const [s0, s1, top] = [i * t, (i + 1) * t, i * h + 0.004];
      const [y0, y1] = o.solid ? [-0.05, -0.05] : [soffit(s0), soffit(s1)];
      if (top - Math.min(y0, y1) < 0.01) continue;
      const c = (s: number, y: number): number => sheet.corner([q, y, -s], [n, 0, 0], s, y, o.tone, 0.94);
      sheet.quad(c(s0, Math.min(y0, top)), c(s1, Math.min(y1, top)), c(s1, top), c(s0, top));
    }
  });
  const last = -o.long - 0.001;
  const low = o.solid ? -0.05 : soffit(o.long);
  out.sheet(o.side).face([[x0, low, last], [x1, low, last], [x1, o.rise - 0.02, last], [x0, o.rise - 0.02, last]], [0, 0, -1], o.tone, 0.9);
  if (o.solid) return;
  const m = o.n * o.cuts;
  const line = (x: number): V3[] => [...Array(m + 1).keys()].map((i): V3 => [x, soffit((o.long * i) / m), (-o.long * i) / m]);
  loft(out, 'web', line(x0), line(x1), { facing: () => [0, -1, 0], across: Math.max(2, Math.round((x1 - x0) / 0.7)), tone: o.tone, shade: () => 0.86 });
}

/** A straight stair, up along +z. */
export function flight(o: FlightOptions): Parts {
  const own = new Parts();
  const kind = o.kind ?? 'stone';
  const n = stepsOf(o.rise, o.steps);
  const a = o.wide / 2;
  const sides: readonly [Side2, Side2] = o.sides ?? ['open', 'open']; // (one comes at it from +z here, so that its left is toward -x; it is turned about at last)
  const seed = o.seed ?? 1;
  const slot = o.slot ?? (kind === 'iron' ? 'iron' : kind === 'timber' ? 'board' : 'trim');
  const solid = (o.under ?? 'solid') === 'solid' && kind === 'stone';
  const thick = clamp(o.long * 0.045, 0.2, 0.5);
  const inset = (s: Side2): number => (s === 'string' && kind !== 'stone' ? 0.045 : 0);
  steps(own, -a + inset(sides[0]), a - inset(sides[1]), { kind, n, rise: o.rise, long: o.long, solid, thick, ends: sides, worn: o.worn ?? 0.6, gone: new Set(o.gone ?? []), risers: o.risers ?? kind === 'timber', slot, side: o.side ?? 'wall', seed, tone: o.tone, cuts: 1 });
  const [h, t] = [o.rise / n, o.long / n];
  const pitch = Math.atan2(o.rise, o.long);
  const at = (x: number, s: number, lift: number): V3 => [x, (o.rise * s) / o.long + lift, -s];
  for (const [i, x] of [[0, -a], [1, a]] as const) {
    const side = sides[i];
    const s = i ? 1 : -1;
    if (kind === 'stone') {
      if (side === 'string') {
        // A low kerb up the side, its top moulded, its foot a squared block.
        const p = pen(0.13, -thick - 0.1).to(0.13, h + 0.1).roll(-0.13, h + 0.1, 0.05, 6).to(-0.13, -thick - 0.1).done(true);
        sweep(own, p, freeTrack([at(x - s * 0.13, -0.02, 0), at(x - s * 0.13, o.long, 0)]), { slot: 'trim', seed: seed + i, stones: 1, start: 'flat', end: 'flat', tone: o.tone });
      }
      continue;
    }
    if (kind === 'iron') {
      beam(own, at(x - s * 0.006, -0.02, -0.06), at(x - s * 0.006, o.long, -0.06), 0.012, 0.2, { slot: 'iron', bevel: 0.003, rough: 0, seed, tone: o.tone });
      continue;
    }
    if (side === 'string') {
      const tall = (h + 0.13) * Math.cos(pitch) + 0.06;
      sweep(own, pen(0.022, -tall / 2).to(0.022, tall / 2 - 0.012).to(0.012, tall / 2).to(-0.012, tall / 2).to(-0.022, tall / 2 - 0.012).to(-0.022, -tall / 2).done(true), freeTrack([at(x - s * 0.022, -t * 0.4, h * 0.45), at(x - s * 0.022, o.long + 0.02, h * 0.45)]), { slot: 'board', seed: seed + i, tone: o.tone, start: 'flat', end: 'flat' });
    } else if (side === 'open') {
      // Cut to the steps, which reach a little over it, each with a bracket under its end.
      for (const q of [x - s * 0.03, x - s * 0.065]) {
        const face: V3[] = [[q, -0.02, 0]];
        for (let k = 0; k < n; k++) face.push([q, (k + 1) * h - 0.036, -k * t], [q, (k + 1) * h - 0.036, -(k + 1) * t]);
        face.push([q, o.rise - 0.28, -o.long], [q, -0.02, -Math.min(o.long * 0.9, (0.28 / o.rise) * o.long)]);
        own.sheet('board').face(face, [q === x - s * 0.03 ? s : -s, 0, 0], o.tone, 0.95, [0, 0], [0, Math.cos(pitch), -Math.sin(pitch)]);
      }
      for (let k = 0; k < n; k++) block(own, [x - s * 0.024, (k + 1) * h - 0.1, -(k + 0.45) * t], [0.012, 0.062, t * 0.72], { slot: 'board', bevel: 0.004, rough: 0, seed: seed + k, tone: o.tone });
    }
  }
  if (kind === 'timber' && o.wide > 1.3) beam(own, at(0, 0.1, -0.17), at(0, o.long, -0.17), 0.1, 0.2, { slot: 'timber', seed: seed + 9, tone: o.tone });
  return new Parts().add(own, { yaw: Math.PI });
}

/** The line a rail stands on beside a flight: `side` -1 its left, 1 its right as one climbs; `inset` metres in from its edge. */
export function flightLine(o: Pick<FlightOptions, 'wide' | 'rise' | 'long' | 'steps'>, side: 1 | -1, inset = 0.1): V3[] {
  const h = o.rise / stepsOf(o.rise, o.steps);
  // (climbing +z with y up, the right hand is toward -x)
  const x = -side * (o.wide / 2 - inset);
  const t = o.long / stepsOf(o.rise, o.steps);
  return [[x, h, t * 0.5], [x, o.rise, o.long - t * 0.5]];
}

export interface RampOptions {
  wide: number;
  rise: number;
  long: number; // in plan
  ribs?: number; // across its tread, for whatever climbs it (one to 0.62 m; 0: none)
  rib?: readonly [high: number, deep: number]; // ([0.045, 0.12])
  under?: 'solid' | 'open'; // solid down to the floor it starts from ('solid'), or a slab borne by two beams and the ribs between them, hung in the air
  sides?: readonly [left: Side2, right: Side2]; // as one climbs it ('open', 'open')
  kerb?: number | false; // how high its edge stands where a side is open (0.3)
  thick?: number; // how deep the beams are of one that hangs (0.25 to 0.6, by its length)
  band?: BandKind; // what is carved along those beams
  slot?: Slot; // its tread ('floor')
  side?: Slot; // its flanks, where it is solid ('wall')
  seed?: number;
  tone?: Tone;
}

/** How high a ramp's edge stands, and how broad it is. */
const kerbOf = (o: Pick<RampOptions, 'kerb'>): number => (o.kerb === false ? 0 : o.kerb ?? 0.3);
const edgeWide = (deep: number): number => clamp(deep * 0.5, 0.2, 0.36);

/** A ramp's open edge, seen from its end: x out of it, y over its tread. A hollow under the beam, its face, a roll at the tread's height, the kerb. */
function edgeLine(deep: number, kerb: number): Profile {
  const b = edgeWide(deep);
  const p = pen(-b, -deep, 4).to(-0.1, -deep).cove(-0.015, -deep + 0.1).to(0, -deep + 0.1).to(0, -0.085).roll(0, 0.015, 0.045, 5);
  if (kerb > 0.08) p.to(0, kerb - 0.05).to(-0.05, kerb).to(-b + 0.05, kerb).to(-b, kerb - 0.05);
  else p.to(-b, 0.015);
  return p.done(true);
}

/** `mid`: where it is to be wound into a spiral, the radius at which its length is true. */
function rampBody(out: Parts, x0: number, x1: number, o: RampOptions, cuts: number, mid?: number): void {
  const slot = o.slot ?? 'floor';
  const seed = o.seed ?? 1;
  const n = o.ribs ?? Math.max(1, Math.round(o.long / 0.62));
  const [rh, rd] = o.rib ?? [0.045, 0.12];
  const solid = (o.under ?? 'solid') === 'solid';
  const deep = solid ? 0.2 : o.thick ?? clamp(o.long * 0.05, 0.25, 0.6);
  const slab = clamp(deep * 0.42, 0.12, 0.32);
  const kerb = kerbOf(o);
  const y = (s: number): number => (o.rise * s) / o.long;
  const m = Math.max(1, Math.max(1, n) * cuts);
  const line = (x: number, lift = 0): V3[] => [...Array(m + 1).keys()].map((i): V3 => [x, y((o.long * i) / m) + lift, (-o.long * i) / m]);
  const [left, right] = [(o.sides?.[0] ?? 'open') !== 'wall', (o.sides?.[1] ?? 'open') !== 'wall'];
  const b = edgeWide(deep);
  const [a0, a1] = [left ? x0 + b - 0.03 : x0, right ? x1 - b + 0.03 : x1]; // between its edges
  const across = Math.max(1, Math.round((a1 - a0) / 0.9));
  loft(out, slot, line(a0), line(a1), { facing: () => [0, 1, 0], across, tone: o.tone });
  /** A bar across it: its head and its foot so high over the tread, at its left and at its right. */
  const bar = (s: number, wide: number, head: number, foot: readonly [number, number], k: number, bevel: number): void => {
    const c: V3[] = [];
    for (let i = 0; i < 8; i++) {
      const q = s + (i & 4 ? -wide / 2 : wide / 2);
      c.push([i & 1 ? a1 - 0.02 : a0 + 0.02, y(q) + (i & 2 ? head : foot[i & 1]), -q]);
    }
    stone(out, c, { slot: 'trim', seed: seed * 7 + k, bevel, rough: 0.003, tone: o.tone, skip: [head > 0 ? '-y' : '+y'] });
  };
  for (let i = 0; i < n; i++) bar(((i + 0.5) * o.long) / n, rd, rh, [-0.05, -0.05], i, 0.016);
  ([[x0, -1, left], [x1, 1, right]] as const).forEach(([x, k, open]) => {
    if (!open) return;
    if (solid) {
      const sheet = out.sheet(o.side ?? 'wall');
      for (let i = 0; i < m; i++) {
        const [s0, s1] = [(o.long * i) / m, (o.long * (i + 1)) / m];
        const c = (s: number, h: number): number => sheet.corner([x, h, -s], [k, 0, 0], s, h, o.tone, 0.94);
        sheet.quad(c(s0, Math.min(-0.05, y(s0))), c(s1, -0.05), c(s1, y(s1)), c(s0, y(s0)));
      }
    }
    const pts = line(x + (solid ? k * 0.02 : 0));
    sweep(out, edgeLine(deep, kerb), runTrack(pts.map((p): V2 => [p[0], p[2]]), pts.map((p) => p[1]), false, k), { slot: 'trim', seed: seed + 40 + k, stones: 1.3, tone: o.tone, start: 'flat', end: 'flat' });
    const tall = deep - 0.235;
    if (solid || !o.band || tall < 0.14) return;
    const true1 = mid ? Math.abs(x) / mid : 1;
    const flat = band({ wide: o.long * true1 - 0.06, high: tall, kind: o.band, seed: seed + k, tone: o.tone, cell: 0.5 });
    out.add(flat.bend(([u, v, w]) => {
      const s = o.long / 2 + (k * u) / true1;
      return [x + k * (w + 0.004), y(s) + v - deep + 0.125, -s];
    }));
  });
  if (solid) {
    out.sheet(o.side ?? 'wall').face([[x0, -0.05, -o.long], [x1, -0.05, -o.long], [x1, o.rise, -o.long], [x0, o.rise, -o.long]], [0, 0, -1], o.tone, 0.9);
    return;
  }
  // From beneath: the slab, and the ribs that carry it from beam to beam; where a side is a wall they are brackets, and deepen toward it.
  loft(out, 'web', line(a0, -slab), line(a1, -slab), { facing: () => [0, -1, 0], across, tone: o.tone, shade: () => 0.74 });
  out.sheet('web').face([[a0, o.rise - slab, -o.long], [a1, o.rise - slab, -o.long], [a1, o.rise, -o.long], [a0, o.rise, -o.long]], [0, 0, -1], o.tone, 0.9);
  const q = Math.max(1, Math.round(o.long / 1.2));
  const foot = (open: boolean): number => -deep * (open ? 0.84 : 1.5);
  for (let i = 0; i < q; i++) bar(((i + 0.5) * o.long) / q, clamp(deep * 0.42, 0.16, 0.34), -slab + 0.02, [foot(left), foot(right)], 60 + i, 0.035);
}

/** A slope, up along +z, with ribs across it for the feet of whoever has feet, and a kerb where its side is open. */
export function ramp(o: RampOptions): Parts {
  const own = new Parts();
  rampBody(own, -o.wide / 2, o.wide / 2, o, 1);
  return new Parts().add(own, { yaw: Math.PI });
}

export interface SpiralOptions {
  kind?: StairKind | 'ramp'; // ('stone')
  r0: number; // its newel's radius, or the well's
  r1: number;
  rise: number;
  sweep: number; // degrees it goes round, clockwise over 0
  from?: number; // degrees where its foot is (0: toward -z)
  steps?: number;
  core?: 'newel' | 'open'; // ('newel')
  outer?: Side2; // ('wall')
  worn?: number;
  gone?: readonly number[];
  slot?: Slot;
  seed?: number;
  tone?: Tone;
  newelOver?: number; // metres its newel stands on over the last step (1)
  kerb?: RampOptions['kerb']; // these three for a ramp
  thick?: number;
  band?: BandKind;
}

const turnOf = (o: SpiralOptions): { mid: number; long: number; dir: 1 | -1 } => {
  const mid = (o.r0 + o.r1) / 2;
  return { mid, long: Math.abs(o.sweep) * RAD * mid, dir: o.sweep >= 0 ? 1 : -1 };
};

/** The middle of a straight ramp's kerb, for a rail to stand on: `side` -1 its left, 1 its right as one climbs. */
export function rampLine(o: Pick<RampOptions, 'wide' | 'rise' | 'long' | 'kerb'>, side: 1 | -1): V3[] {
  const x = -side * (o.wide / 2 - 0.11);
  const k = kerbOf(o) - 0.01;
  return [[x, k, 0], [x, o.rise + k, o.long]];
}

/** A winding stair about the origin. */
export function spiral(o: SpiralOptions): Parts {
  const own = new Parts();
  const kind = o.kind ?? 'stone';
  const { mid, long, dir } = turnOf(o);
  const seed = o.seed ?? 1;
  const over = (o.outer ?? 'wall') === 'wall' ? 0.05 + o.r1 * 0.02 : 0;
  const into = (o.core ?? 'newel') === 'newel' ? 0.05 + o.r0 * 0.06 : 0;
  const [near, far] = [o.r0 - into, o.r1 + over];
  const [x0, x1] = dir > 0 ? [-far, -near] : [near, far]; // (so that it is wound and not mirrored)
  const inner: Side2 = (o.core ?? 'newel') === 'newel' ? 'wall' : 'open';
  const ends: readonly [Side2, Side2] = dir > 0 ? [o.outer ?? 'wall', inner] : [inner, o.outer ?? 'wall'];
  const n = o.steps ?? Math.max(2, Math.round(o.rise / 0.19));
  const cuts = Math.max(1, Math.round(Math.abs(o.sweep) / n / 9));
  if (kind === 'ramp') rampBody(own, x0, x1, { wide: 0, rise: o.rise, long, under: 'open', sides: ends, slot: o.slot, seed, tone: o.tone, kerb: o.kerb, thick: o.thick, band: o.band }, Math.max(1, Math.round(Math.abs(o.sweep) / Math.max(1, Math.round(long / 0.62)) / 6)), mid);
  else steps(own, x0, x1, { kind, n, rise: o.rise, long, solid: false, thick: clamp(o.r1 * 0.1, 0.16, 0.45), ends, worn: o.worn ?? 0.8, gone: new Set(o.gone ?? []), risers: kind === 'timber', slot: o.slot ?? (kind === 'timber' ? 'board' : kind === 'iron' ? 'iron' : 'trim'), side: 'trim', seed, tone: o.tone, cuts });
  const from = (o.from ?? 0) * RAD;
  own.bend(([x, y, z]) => {
    const a = from + (dir * -z) / mid;
    const r = Math.abs(x);
    return [Math.sin(a) * r, y, -Math.cos(a) * r];
  });
  if ((o.core ?? 'newel') === 'newel') {
    const head = o.rise + (o.newelOver ?? 1);
    if (kind === 'iron') {
      sweep(own, rod(o.r0, 12), freeTrack([[0, -0.05, 0], [0, head, 0]], [0, 0, 1]), { slot: 'iron', seed, stones: 2.4, joint: 0.004, deep: 0.004, tone: o.tone, end: 'flat' });
      for (let i = 0; i < n; i++) sweep(own, pen(0, -0.05).to(0.025, -0.045).to(0.025, 0.004).to(0, 0.008).done(), ringTrack(o.r0, ((i + 1) * o.rise) / n - 0.01, 12), { slot: 'iron', wall: true, tone: o.tone });
      sweep(own, pen(0, 0, 4).roll(0, 0.1, 0.05, 6).done(), ringTrack(0.03, head, 10), { slot: 'iron', tone: o.tone });
    } else {
      // Each step and its piece of the newel are one stone, so the joints go up it as the steps do.
      const h = o.rise / n;
      const joints = [...Array(Math.floor(head / h)).keys()].map((i) => 0.05 + i * h).filter((y) => y > 0.1);
      sweep(own, rod(o.r0, o.r0 > 0.5 ? 20 : 14), freeTrack([[0, -0.05, 0], [0, head, 0]], [0, 0, 1]), { slot: kind === 'timber' ? 'timber' : 'trim', seed: seed + 3, stones: kind === 'timber' ? undefined : joints, tone: o.tone, end: 'flat', proud: 0.003 });
      if (kind !== 'timber') sweep(own, moulding('astragal'), ringTrack(o.r0, head - 0.12, 16), { slot: 'trim', tone: o.tone });
    }
  }
  return own;
}

/** A point of a spiral's climb: `s` 0..1 of the way, `r` metres from its axis. */
export function spiralAt(o: SpiralOptions, s: number, r: number, lift = 0): V3 {
  const a = ((o.from ?? 0) + o.sweep * s) * RAD;
  return [Math.sin(a) * r, o.rise * s + lift, -Math.cos(a) * r];
}
/** The line a rail stands on along a spiral's outer or inner edge (a ramp's: on its kerb), or a groove for the hand along its wall. */
export function spiralLine(o: SpiralOptions, r = o.r1 - 0.08): V3[] {
  const n = Math.max(6, Math.ceil(Math.abs(o.sweep) / 9));
  const h = o.rise / (o.steps ?? Math.max(2, Math.round(o.rise / 0.19)));
  return [...Array(n + 1).keys()].map((i) => spiralAt(o, i / n, r, o.kind === 'ramp' ? kerbOf(o) - 0.01 : lerp(h, 0, i / n) + h * 0.3));
}

export interface GiantOptions {
  wide: number;
  steps: number;
  rise: number; // of one step
  tread: number; // of one step
  cut?: { at: number; wide: number } | null; // the small steps men have hacked into them: metres from the middle, and how broad
  lean?: number; // metres they have tipped
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

/** Steps for what had longer legs, each of two or three great blocks; and, where `cut`, the small ones that men have hacked into them since, at so many metres from the middle. */
export function giantStairs(o: GiantOptions): Parts {
  const own = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 61);
  const slot = o.slot ?? 'trim';
  const a = o.wide / 2;
  const cut = o.cut;
  for (let i = 0; i < o.steps; i++) {
    const top = (i + 1) * o.rise;
    const [z1, z0] = [-i * o.tread, -(i + 1) * o.tread - 0.5];
    const spans: [number, number][] = cut ? [[-a, cut.at - cut.wide / 2], [cut.at + cut.wide / 2, a]] : [[-a, a]];
    for (const [l, q] of spans) {
      const n = Math.max(1, Math.round((q - l) / 3.4));
      let x = l;
      for (let k = 0; k < n; k++) {
        const end = k === n - 1 ? q : l + ((q - l) * (k + 1 + (r() - 0.5) * 0.4)) / n;
        const lean = (o.lean ?? 0.02) * (noise2(i * 3.1, k * 2.7, seed) - 0.5) * 2;
        const c: V3[] = [];
        for (let j = 0; j < 8; j++) c.push([j & 1 ? end - 0.006 : x + 0.006, top - (j & 2 ? 0 : o.rise + 0.3) + (j & 1 ? lean : -lean) * (j & 2 ? 1 : 0), j & 4 ? z1 + (r() - 0.5) * 0.05 : z0]);
        stone(own, c, { slot, seed: seed * 17 + i * 5 + k, bevel: 0.05, rough: 0.02, tone: o.tone, skip: ['-z', '-y'] });
        x = end;
      }
    }
    if (!cut) continue;
    const n = Math.max(2, Math.ceil(o.rise / 0.21));
    const [h, t] = [o.rise / n, Math.min(0.34, (o.tread * 0.9) / n)];
    for (let k = 0; k < n; k++) {
      const z = z1 - o.tread + (n - k) * t; // they are cut back into the block over them, and come out on its head
      wornStone(own, slot, [cut.at - cut.wide / 2 - 0.02, cut.at + cut.wide / 2 + 0.02], [k === n - 1 ? z1 - o.tread - 0.6 : z - t - 0.05, z], i * o.rise + k * h - 0.05, h + 0.05 + (r() - 0.5) * 0.02, 0.05, seed * 31 + i * 9 + k, o.tone);
    }
  }
  return new Parts().add(own, { yaw: Math.PI });
}

export type LadderLook = 'iron' | 'wood' | 'rope' | 'holds';
/** A ladder up a wall: its foot's middle is the origin, the wall behind it at z = 0, one climbs it looking to -z. Rungs every 0.3 m. */
export function ladder(o: { high: number; look?: LadderLook; wide?: number; off?: number; over?: number; gone?: readonly number[]; seed?: number; tone?: Tone }): Parts {
  const out = new Parts();
  const look = o.look ?? 'iron';
  const w = o.wide ?? 0.44;
  const z = o.off ?? 0.18;
  const seed = o.seed ?? 1;
  const r = stream(seed * 5);
  const top = o.high + (o.over ?? (look === 'holds' ? 0 : 0.9));
  const rungs = Math.floor((o.high + (look === 'holds' ? -0.1 : 0.2)) / 0.3);
  const gone = new Set(o.gone ?? []);
  for (let i = 1; i <= rungs; i++) {
    if (gone.has(i)) continue;
    const y = i * 0.3;
    if (look === 'iron') sweep(out, rod(0.012, 6), freeTrack([[-w / 2, y, z], [w / 2, y, z]], [0, 1, 0]), { slot: 'iron', tone: o.tone });
    else if (look === 'wood') sweep(out, rod(0.018, 7, 0.022), freeTrack([[-w / 2 - 0.02, y + (r() - 0.5) * 0.01, z], [w / 2 + 0.02, y + (r() - 0.5) * 0.01, z]], [0, 1, 0]), { slot: 'timber', seed: seed + i, tone: o.tone });
    else if (look === 'rope') sweep(out, rod(0.017, 6), freeTrack([[-w / 2 - 0.03, y + (r() - 0.5) * 0.03, z], [w / 2 + 0.03, y + (r() - 0.5) * 0.03, z]], [0, 1, 0]), { slot: 'timber', seed: seed + i, tone: o.tone, start: 'flat', end: 'flat' });
    else {
      // Stones left standing out of the wall, one for the hand and one for the foot, either side of the middle, their heads worn hollow.
      const x = (i % 2 ? 1 : -1) * 0.13 + (r() - 0.5) * 0.04;
      const a = 0.1 + r() * 0.02;
      wornStone(out, 'trim', [x - a, x + a], [-0.06, 0.13 + r() * 0.03], y - 0.1, 0.1, 0.016, seed + i, o.tone);
      out.sheet('trim').face([[x - a, y - 0.1, -0.06], [x + a, y - 0.1, -0.06], [x + a, y - 0.1, 0.13], [x - a, y - 0.1, 0.13]], [0, -1, 0], o.tone, 0.6);
    }
  }
  if (look === 'holds') return out;
  for (const s of [-1, 1]) {
    const x = (s * w) / 2;
    if (look === 'iron') {
      beam(out, [x, -0.03, z], [x, top, z], 0.012, 0.05, { slot: 'iron', bevel: 0.003, rough: 0, seed, tone: o.tone, up: [0, 0, 1] });
      for (let y = 0.6; y < o.high; y += 1.8) beam(out, [x, y, z], [x, y, -0.02], 0.05, 0.01, { slot: 'iron', bevel: 0.002, rough: 0, seed, tone: o.tone });
    } else if (look === 'wood') beam(out, [x * 1.08, -0.03, z], [x * 0.98, top, z], 0.045, 0.08, { slot: 'timber', bevel: 0.008, rough: 0.003, seed: seed + s, tone: o.tone, up: [0, 0, 1] });
    else {
      const pts = [...Array(Math.ceil(top / 0.6) + 1).keys()].map((i): V3 => [x + (r() - 0.5) * 0.02, Math.min(top, i * 0.6), z + (r() - 0.5) * 0.03]);
      sweep(out, rod(0.015, 6), freeTrack(pts, [0, 0, 1], false, 60), { slot: 'rope', turn: (q) => q * 20, step: 0.15, tone: o.tone });
    }
  }
  return out;
}

/** A wall's skirting or string that climbs beside a stair, parallel to its pitch: along z from the flight's foot to its head, on the side given. */
export function climbing(o: Pick<FlightOptions, 'wide' | 'rise' | 'long'>, side: 1 | -1, name: Parameters<typeof moulding>[0], lift: number, slot: Slot = 'trim', seed = 1): Parts {
  const out = new Parts();
  const x = (-side * o.wide) / 2;
  sweep(out, moulding(name), runTrack([[x, 0], [x, o.long]], [lift, o.rise + lift], false, x < 0 ? -1 : 1), { slot, seed, stones: slot === 'trim' ? 1.1 : undefined });
  return out;
}
