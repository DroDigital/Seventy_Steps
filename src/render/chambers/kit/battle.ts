/**
 * What is built to be held, and what holds a wall up: battlements on a line, straight or round a tower, with corbels and the holes between them through which things were dropped;
 * buttresses that step back as they rise, the arches that fly from them, pinnacles, the large stones of an outer corner, and turrets. A buttress stands as an opening does: the wall's face is
 * z = 0, its foot y = 0, and it comes out toward +z.
 */

import { add3, clamp, cross3, dim, lerp, mul3, norm3, Parts, PLAIN, stream, sub3, wind, type Slot, type Tone, type V2, type V3 } from './mesh';
import { bar, copingRoll, coping, moulding, pen, type MouldingName } from './profile';
import { spire, type CoverKind } from './roofs';
import { block, loft, stone } from './stone';
import { archTrack, freeTrack, runTrack, sweep } from './sweep';
import { corbel } from './vaults';
import { wall } from './wall';
import { loop } from './windows';

export interface BattlementOptions {
  long: number; // its run, x from -long/2
  high?: number; // the breast between the merlons, over the walk (1.05)
  merlon?: number; // how far a merlon stands over that (0.9)
  wide?: number; // a merlon's breadth, about (1.3)
  gap?: number; // (0.75)
  thick?: number; // (0.5)
  loops?: boolean; // a slit in every other merlon (true)
  forked?: boolean; // swallow-tailed heads (false)
  out?: number; // how far it stands before the wall on corbels, with holes between them (0: flush)
  corbels?: number; // metres from one to the next (0.85)
  drop?: number; // how high the corbels are (0.9)
  ends?: readonly [boolean, boolean]; // its ends are seen ([false, false])
  string?: MouldingName | null; // a moulding at the walk's height on its face ('string'; none over corbels)
  gone?: readonly (readonly [number, number])[]; // stretches where the merlons are down
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

/** A battlement, straight: its outer face z = 0 (or `out`), its walk's level y = 0, its thickness toward -z. Round a tower: `wind` it at the wall's radius. */
export function battlement(o: BattlementOptions): Parts {
  const out = new Parts();
  const slot = o.slot ?? 'wall';
  const seed = o.seed ?? 1;
  const r = stream(seed * 31);
  const t = o.thick ?? 0.5;
  const z = o.out ?? 0;
  const [h, m] = [o.high ?? 1.05, o.merlon ?? 0.9];
  const a = o.long / 2;
  const pitch = (o.wide ?? 1.3) + (o.gap ?? 0.75);
  const n = Math.max(1, Math.round(o.long / pitch));
  const each = o.long / n;
  const gap = ((o.gap ?? 0.75) / pitch) * each;
  // Its outline: from the left end, merlon and gap by turns, a half merlon at each end so that two stretches meet in a whole one.
  const merlons: [number, number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const c = -a + i * each;
    const [x0, x1] = [Math.max(-a, c - (each - gap) / 2), Math.min(a, c + (each - gap) / 2)];
    const gone = (o.gone ?? []).some(([p, q]) => c > p && c < q);
    merlons.push([x0, x1, gone ? h * (0.35 + r() * 0.5) + (r() < 0.3 ? 0.4 : 0) : h + m + (r() - 0.5) * 0.015]);
  }
  const line: V2[] = [];
  merlons.forEach(([x0, x1, y], i) => {
    if (i) line.push([x0, h], [x0, y]);
    else line.push([x0, y]);
    line.push([x1, y]);
    if (i < n) line.push([x1, h]);
  });
  const foot = z > 0 ? 0 : -0.02;
  const slits = o.loops === false ? [] : merlons.filter(([x0, x1, y], i) => i % 2 === 1 && x1 - x0 > 0.8 && y > h + m * 0.8).map(([x0, x1]) => (x0 + x1) / 2);
  const slit = (x: number, w: number): V2[] => [[x - w, h * 0.72], [x + w, h * 0.72], [x + w, h + m * 0.62], [x - w, h + m * 0.62]];
  const tone = o.tone ?? PLAIN;
  const faces = out.sheet(slot);
  // Faces in pieces no broader than a merlon, so that it can be wound about a tower.
  const marks = [...new Set([...line.map((p) => p[0]), ...merlons.map(([x0, x1]) => (x0 + x1) / 2)])].sort((p, q) => p - q);
  const headAt = (x: number): number => merlons.find(([x0, x1]) => x > x0 && x < x1)?.[2] ?? h;
  for (const [zz, s] of [[z, 1], [z - t, -1]] as const) for (let i = 0; i + 1 < marks.length; i++) {
    const [x0, x1] = [marks[i], marks[i + 1]];
    if (x1 - x0 < 1e-4) continue;
    const y = headAt((x0 + x1) / 2);
    const w = s > 0 ? 0.035 : 0.16;
    const cut = slits.find((x) => Math.abs(x - x0) < 1e-4 || Math.abs(x - x1) < 1e-4);
    const [lo, hi] = [h * 0.72, h + m * 0.62];
    const pts: V3[] = cut === undefined ? [[x0, foot, zz], [x1, foot, zz], [x1, y, zz], [x0, y, zz]] : Math.abs(cut - x0) < 1e-4 ? [[x0, foot, zz], [x1, foot, zz], [x1, y, zz], [x0, y, zz], [x0, hi, zz], [x0 + w, hi, zz], [x0 + w, lo, zz], [x0, lo, zz]] : [[x0, foot, zz], [x1, foot, zz], [x1, lo, zz], [x1 - w, lo, zz], [x1 - w, hi, zz], [x1, hi, zz], [x1, y, zz], [x0, y, zz]];
    faces.face(pts, [0, 0, s], tone, (p) => (p[1] < 0.3 ? 0.86 : 1));
  }
  for (const x of slits) {
    const [f, b] = [slit(x, 0.035), slit(x, 0.16)];
    loft(out, slot, f.map(([p, q]): V3 => [p, q, z]), b.map(([p, q]): V3 => [p, q, z - t]), { closed: true, flat: true, facing: (p) => [x - p[0], h + 0.2 - p[1], 0], tone: dim(tone, 0.82) });
  }
  merlons.forEach(([x0, x1, y], i) => {
    const cheek = (x: number, s: number): void => faces.face([[x, h, z], [x, y, z], [x, y, z - t], [x, h, z - t]], [s, 0, 0], dim(tone, 0.95));
    if (i) cheek(x0, -1);
    if (i < n) cheek(x1, 1);
    if (y < h + m * 0.8) {
      // torn: a few stones of its foot, its top of rubble
      out.sheet('core').face([[x0, y, z], [x1, y, z], [x1, y, z - t], [x0, y, z - t]], [0, 1, 0], tone);
      for (let k = 0; k < 4; k++) block(out, [lerp(x0 + 0.16, x1 - 0.16, r()), y - 0.03, z - t * (0.3 + r() * 0.4)], [0.2 + r() * 0.2, 0.1 + r() * 0.16, 0.2 + r() * 0.16], { slot: r() < 0.5 ? slot : 'core', seed: seed * 7 + i * 5 + k, bevel: 0.02, rough: 0.03, tone });
      return;
    }
    if (o.forked) {
      for (const s of [-1, 1]) {
        const c = (x0 + x1) / 2;
        const e = s < 0 ? x0 : x1;
        const P: V3[] = [[c, y, z], [e, y, z], [e, y + 0.5, z], [lerp(c, e, 0.7), y + 0.42, z]];
        const Q = P.map((p): V3 => [p[0], p[1], z - t]);
        faces.face(P, [0, 0, 1], tone);
        faces.face(Q, [0, 0, -1], tone);
        loft(out, 'trim', [P[1], P[2], P[3], P[0]], [Q[1], Q[2], Q[3], Q[0]], { flat: true, facing: (p) => sub3(p, [lerp(c, e, 0.6), y + 0.2, z - t / 2]), tone });
      }
      return;
    }
    const ends = { start: i ? 'return' : 'open', end: i < n ? 'return' : 'open' } as const;
    sweep(out, copingRoll(t, 0.24, 0.055), freeTrack([[x0 - (i ? 0.02 : 0), y, z - t / 2], [(x0 + x1) / 2, y, z - t / 2], [x1 + (i < n ? 0.02 : 0), y, z - t / 2]], [0, 1, 0]), { slot: 'trim', seed: seed + i, tone, ...ends, start: i ? 'flat' : 'open', end: i < n ? 'flat' : 'open' });
  });
  for (let i = 0; i < n; i++) sweep(out, pen(z + 0.05, 0).to(z + 0.06, 0.03).to(z + 0.05, 0.07).to(z - t + 0.04, 0.13).to(z - t - 0.05, 0.12).to(z - t - 0.05, 0).done(true), { ...runTrack([[merlons[i][1], 0], [merlons[i + 1][0], 0]], h, false, 1) }, { slot: 'trim', seed: seed + 40 + i, tone, stones: 0.8 });
  (o.ends ?? [false, false]).forEach((seen, i) => {
    if (!seen) return;
    const x = i ? a : -a;
    faces.face([[x, foot, z], [x, merlons[i ? n : 0][2], z], [x, merlons[i ? n : 0][2], z - t], [x, foot, z - t]], [i ? 1 : -1, 0, 0], tone);
  });
  if (z > 0) {
    const every = each / Math.max(1, Math.round(each / (o.corbels ?? 0.85)));
    const c = Math.round(o.long / every);
    const drop = o.drop ?? 0.9;
    const w = Math.min(0.3, every * 0.38);
    for (let i = 0; i <= c; i++) {
      const x = -a + i * every;
      // at a seam each stretch draws the half that is its own
      corbel(out, [x, -0.3, 0], { wide: i === 0 || i === c ? w * 0.98 : w, out: z - 0.03, high: drop, kind: 'stepped', seed: seed + i, tone });
      if (i === c) continue;
      // a small arch between two of them, and the dark hole behind it
      const [x0, x1] = [x + w / 2, x + every - w / 2];
      const rad = (x1 - x0) / 2;
      const arch = [...Array(7).keys()].map((k): V2 => [x0 + rad - Math.cos((k / 6) * Math.PI) * rad, -0.3 + Math.sin((k / 6) * Math.PI) * Math.min(rad, 0.27)]);
      faces.face([[x, 0, z], [x, -0.3, z], ...arch.map(([p, q]): V3 => [p, q, z]), [x + every, -0.3, z], [x + every, 0, z]], [0, 0, 1], tone);
      const back = (d: number): V3[] => arch.map(([p, q]): V3 => [p, q, d]);
      loft(out, slot, back(z), back(z - 0.28), { facing: (p) => [x0 + rad - p[0], -0.4 - p[1], 0], tone: dim(tone, 0.7) });
      faces.face([...back(z - 0.28)].map((p): V3 => p), [0, 0, -1], dim(tone, 0.4));
      out.sheet('core').face([[x0, -0.02, 0], [x1, -0.02, 0], [x1, -0.02, z - 0.28], [x0, -0.02, z - 0.28]], [0, -1, 0], [0.05, 0.05, 0.05]);
      faces.face([[x - 0.001, -0.3, z], [x0, -0.3, z], [x0, -0.3, 0], [x - 0.001, -0.3, 0]], [0, -1, 0], dim(tone, 0.5));
      faces.face([[x1, -0.3, z], [x + every, -0.3, z], [x + every, -0.3, 0], [x1, -0.3, 0]], [0, -1, 0], dim(tone, 0.5));
      for (const [px, s] of [[x0, 1], [x1, -1]] as const) faces.face([[px, -0.3, 0], [px, -0.3, z - 0.28], [px, -0.02, z - 0.28], [px, -0.02, 0]], [s, 0, 0], dim(tone, 0.35));
    }
  }
  if (o.string !== null && !z) sweep(out, moulding(o.string ?? 'string'), runTrack([...Array(Math.ceil(o.long / 1.2) + 1).keys()].map((i, _, all): V2 => [lerp(-a, a, i / (all.length - 1)), 0]), -0.02), { slot: 'trim', seed, tone, stones: 0.9 });
  return out;
}

/** The same along a line in plan (x, z), mitred at its corners. The outside is on the right of the way it goes (looking down, x right, z toward one); `side` -1: on its left. */
export function battlements(line: readonly V2[], o: Omit<BattlementOptions, 'long'> & { closed?: boolean; side?: 1 | -1 }): Parts {
  const out = new Parts();
  const pts = o.side === -1 ? [...line].reverse() : [...line];
  const n = o.closed ? pts.length : pts.length - 1;
  const t = o.thick ?? 0.5;
  const dir = (i: number): V2 => {
    const [p, q] = [pts[(i + pts.length) % pts.length], pts[(i + 1 + pts.length) % pts.length]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  };
  for (let i = 0; i < n; i++) {
    const [p, q] = [pts[i], pts[(i + 1) % pts.length]];
    const d = dir(i);
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const turn = (e: V2, f: V2): number => Math.tan(Math.atan2(e[0] * f[1] - e[1] * f[0], e[0] * f[0] + e[1] * f[1]) / 2);
    const [at0, at1] = [o.closed || i > 0 ? turn(dir(i - 1), d) : 0, o.closed || i < n - 1 ? turn(d, dir(i + 1)) : 0];
    const own = battlement({ ...o, long, string: o.string, seed: (o.seed ?? 1) * 17 + i, ends: [!o.closed && i === 0, !o.closed && i === n - 1] });
    const reach = Math.min(long / 2, t + 0.3);
    // A mitre at each end: where the line turns toward the outside, what stands out is shortened and what lies within drawn on.
    own.bend(([x, y, z]) => [x + z * at0 * clamp(1 - (x + long / 2) / reach) - z * at1 * clamp(1 - (long / 2 - x) / reach), y, z]);
    out.add(own, { at: [(p[0] + q[0]) / 2, 0, (p[1] + q[1]) / 2], yaw: Math.atan2(-d[1], d[0]) });
  }
  return out;
}

/** Large stones, long and short by turns, up an outer corner at the origin whose two faces look to +z and to +x. */
export function quoins(out: Parts, o: { high: number; at?: V3; yaw?: number; long?: number; proud?: number; course?: number; seed?: number; slot?: Slot; tone?: Tone }): void {
  const own = new Parts();
  const r = stream((o.seed ?? 1) * 7);
  const p = o.proud ?? 0.012;
  const n = Math.max(1, Math.round(o.high / (o.course ?? 0.34)));
  for (let i = 0; i < n; i++) {
    const [a, b] = [(o.long ?? 0.62) * (0.9 + r() * 0.2), (o.long ?? 0.62) * (0.5 + r() * 0.12)];
    const [x, z] = i % 2 ? [a, b] : [b, a];
    const h = o.high / n;
    block(own, [p - x / 2, i * h, p - z / 2], [x, h, z], { slot: o.slot ?? 'trim', seed: (o.seed ?? 1) * 41 + i, bevel: 0.012, rough: 0.004, tone: o.tone, skip: ['-x', '-z'], long: i % 2 ? 0 : 2 });
  }
  out.add(own, { at: o.at, yaw: o.yaw });
}

export interface ButtressOptions {
  high: number;
  wide: number;
  deep: number; // at its foot
  stages?: number; // (2)
  cap?: 'slope' | 'gable' | 'pinnacle' | 'clasp'; // how it ends ('slope': its last weathering runs into the wall; 'clasp': it goes on up under something else)
  plinth?: boolean; // (true)
  quoins?: boolean; // dressed stones up its edges (true)
  slot?: Slot;
  seed?: number;
  tone?: Tone;
}

/** A buttress that steps back as it climbs, each step sloped for the rain with a drip under its edge. */
export function buttress(o: ButtressOptions): Parts {
  const out = new Parts();
  const slot = o.slot ?? 'wall';
  const seed = o.seed ?? 1;
  const n = o.stages ?? 2;
  const tone = o.tone ?? PLAIN;
  const cap = o.cap ?? 'slope';
  const foot = o.plinth === false ? 0 : Math.min(0.55, o.high * 0.09);
  const faces = out.sheet(slot);
  const body = (w: number, d: number, y0: number, y1: number): void => {
    const a = w / 2;
    faces.face([[-a, y0, d], [a, y0, d], [a, y1, d], [-a, y1, d]], [0, 0, 1], tone);
    for (const s of [-1, 1]) faces.face([[s * a, y0, 0], [s * a, y0, d], [s * a, y1, d], [s * a, y1, 0]], [s, 0, 0], dim(tone, 0.96));
    if (o.quoins !== false && y1 - y0 > 0.5) for (const s of [1, -1]) quoins(out, { high: y1 - y0, at: [s * a, y0, d], yaw: s > 0 ? 0 : -Math.PI / 2, long: Math.min(w, d) * 0.56, seed: seed + Math.round(y0 * 7) + s, tone });
  };
  /** A sloped course from one size up to a smaller one, its lower edge standing out as a drip. */
  const weather = (w0: number, d0: number, w1: number, d1: number, y: number, rise: number, i: number): void => {
    const [a, b] = [w0 / 2, w1 / 2];
    const e = 0.05;
    const c: V3[] = [[-a - e, y, 0], [a + e, y, 0], [-b, y + rise, 0], [b, y + rise, 0], [-a - e, y, d0 + e], [a + e, y, d0 + e], [-b, y + rise, d1], [b, y + rise, d1]];
    const sheet = out.sheet('trim');
    const lip = 0.075;
    const put = (p: V3[], m: V3): void => sheet.face(p, m, dim(tone, 0.97));
    const up = (q: V3): V3 => [q[0], q[1] + lip, q[2]];
    const [p, q, f, g] = [up(c[4]), up(c[5]), c[7], c[6]];
    put([p, q, f, g], norm3(cross3(sub3(q, p), sub3(g, p))));
    for (const s of [0, 1]) {
      const [l, k, m, j] = [up(c[s]), up(c[4 + s]), c[6 + s], c[2 + s]];
      const nn = norm3(cross3(sub3(k, l), sub3(j, l)));
      put([l, k, m, j], nn[0] * (s ? 1 : -1) < 0 ? mul3(nn, -1) : nn);
    }
    sweep(out, pen(-e, 0).to(0, 0).to(0, lip).to(-e, lip).done(), runTrack([[a + e, 0], [a + e, d0 + e], [-a - e, d0 + e], [-a - e, 0]], y, false, -1), { slot: 'trim', seed: seed + i, tone, wall: false, stones: 0.55 });
    out.sheet('trim').face([[-a - e, y, 0], [a + e, y, 0], [a + e, y, d0 + e], [-a - e, y, d0 + e]], [0, -1, 0], dim(tone, 0.6));
  };
  const size = (i: number): [number, number] => [o.wide * (1 - i * 0.07), o.deep * (1 - (i / (n + 0.35)) * 0.92)];
  if (foot) {
    const [w, d] = [o.wide + 0.14, o.deep + 0.07];
    body(w, d, -0.05, foot);
    weather(w, d, o.wide, o.deep, foot, 0.1, 30);
  }
  let y = foot ? foot + 0.1 : -0.05;
  const shares = [...Array(n).keys()].map((i) => 1 - i * 0.14);
  const all = shares.reduce((s, x) => s + x, 0);
  for (let i = 0; i < n; i++) {
    const [w, d] = size(i);
    const last = i === n - 1;
    const [w1, d1] = last ? [w * 0.96, 0] : size(i + 1);
    const rise = last && cap !== 'slope' ? 0 : (d - d1) * 1.35;
    const top = last ? o.high - rise : y + ((o.high - foot) * shares[i]) / all - rise;
    body(w, d, y, top);
    if (rise > 0) weather(w, d, w1, d1, top, rise, i);
    y = top + rise;
    if (last && cap === 'gable') {
      const g = w * 0.75;
      for (const s of [-1, 1]) {
        const m = norm3([s * g, w / 2, 0]);
        out.sheet('trim').face([[s * (w / 2 + 0.05), top - 0.05, 0], [s * (w / 2 + 0.05), top - 0.05, d + 0.07], [0, top + g, d + 0.07], [0, top + g, 0]], m, tone);
      }
      faces.face([[-w / 2, top, d], [w / 2, top, d], [0, top + g, d]], [0, 0, 1], tone);
      for (const s of [-1, 1]) sweep(out, bar(0.1, 0.1, 0.02), freeTrack([[s * (w / 2 + 0.03), top - 0.05, d + 0.03], [0, top + g, d + 0.03]], [0, 0, 1]), { slot: 'trim', seed: seed + 60 + s, tone });
      finialBud(out, [0, top + g + 0.02, d * 0.9], 0.36, tone);
    }
    if (last && cap === 'pinnacle') {
      out.sheet('trim').face([[-w / 2, top, 0], [w / 2, top, 0], [w / 2, top, d], [-w / 2, top, d]], [0, 1, 0], tone);
      out.add(pinnacle({ wide: Math.min(w, d) * 0.9, high: Math.min(w, d) * 5, seed, tone: o.tone }), { at: [0, top, d / 2] });
    }
  }
  return out;
}

/** A bud of stone on a stalk, as ends a gable. */
export function finialBud(out: Parts, at: V3, high: number, tone?: Tone): void {
  const own = new Parts();
  const ring: readonly (readonly [number, number])[] = [[0, 0.2], [0.3, 0.13], [0.36, 0.3], [0.46, 0.32], [0.55, 0.16], [0.66, 0.24], [0.84, 0.2], [1, 0.02]];
  for (let i = 0; i + 1 < ring.length; i++) {
    const at2 = ([y, r]: readonly [number, number]): V3[] => [...Array(8).keys()].map((k): V3 => [Math.sin((k / 8) * Math.PI * 2) * r * high, y * high, Math.cos((k / 8) * Math.PI * 2) * r * high]);
    loft(own, 'trim', at2(ring[i]), at2(ring[i + 1]), { closed: true, facing: (p) => [p[0], 0.001, p[2]], tone });
  }
  out.add(own, { at });
}

/** A square shaft with a gablet on each side and a small spire with budded edges over them. */
export function pinnacle(o: { wide: number; high: number; buds?: number; seed?: number; tone?: Tone }): Parts {
  const out = new Parts();
  const [w, h] = [o.wide, o.high];
  const s = h * 0.34;
  const tone = o.tone ?? PLAIN;
  block(out, [0, 0, 0], [w, s, w], { slot: 'trim', seed: o.seed, bevel: w * 0.04, rough: 0.003, tone, skip: ['-y'] });
  sweep(out, moulding('astragal'), runTrack([[w / 2, w / 2], [w / 2, -w / 2], [-w / 2, -w / 2], [-w / 2, w / 2]], s * 0.5, true, 1), { slot: 'trim', tone });
  const g = w * 0.62;
  for (let i = 0; i < 4; i++) {
    const own = new Parts();
    own.sheet('trim').face([[-w * 0.56, 0, w * 0.54], [w * 0.56, 0, w * 0.54], [0, g, w * 0.54]], [0, 0, 1], tone);
    for (const k of [-1, 1]) {
      own.sheet('trim').face([[k * w * 0.56, 0, w * 0.54], [0, g, w * 0.54], [0, g, 0], [k * w * 0.56, 0, 0]], norm3([k * g, w * 0.56, 0]), tone);
      sweep(own, bar(w * 0.1, w * 0.1, w * 0.02), freeTrack([[k * w * 0.56, 0, w * 0.55], [0, g, w * 0.55]], [0, 0, 1]), { slot: 'trim', tone, start: 'flat' });
    }
    finialBud(own, [0, g, w * 0.5], w * 0.3, tone);
    out.add(own, { at: [0, s, 0], yaw: (i * Math.PI) / 2 });
  }
  const top = h - w * 0.5;
  const q = w * 0.46;
  const sheet = out.sheet('trim');
  for (let i = 0; i < 4; i++) {
    const t = (i * Math.PI) / 2;
    const [c, d] = [Math.cos(t), Math.sin(t)];
    const e = (x: number, z: number): V3 => [x * c + z * d, 0, -x * d + z * c];
    const [a, b] = [add3(e(-q, q), [0, s, 0]), add3(e(q, q), [0, s, 0])];
    const n = e(0, 1);
    sheet.face([a, b, [0, top, 0]], norm3([n[0] * (top - s), q, n[2] * (top - s)]), tone);
    const k = o.buds ?? 5;
    for (let j = 1; j < k; j++) {
      const p = mul3(a, 1 - j / k);
      const at: V3 = [p[0] * 1.02, lerp(s, top, j / k), p[2] * 1.02];
      const own = new Parts();
      stone(own, [0, 1, 2, 3, 4, 5, 6, 7].map((m): V3 => [(m & 1 ? 0.5 : -0.5) * w * 0.13, (m & 2 ? 0.1 : -0.06) * w, (m & 4 ? 0.2 : -0.06) * w]), { slot: 'trim', bevel: w * 0.03, rough: 0.002, seed: j + i * 9, tone });
      out.add(own, { at, yaw: Math.atan2(a[0], a[2]), pitch: -0.4 });
    }
  }
  finialBud(out, [0, top - 0.02, 0], w * 0.6, tone);
  return out;
}

export interface FlyerOptions {
  reach: number; // from the pier to the wall
  rise: number; // of its half arch
  high: number; // where its crown presses the wall
  thick?: number; // (0.55)
  deep?: number; // (0.5)
  seed?: number;
  tone?: Tone;
  slot?: Slot;
}

/** A flying buttress: half an arch from a pier standing `reach` before the wall up to the wall, where its crown presses `high` over the origin. It springs `rise` lower. */
export function flyer(o: FlyerOptions): Parts {
  const out = new Parts();
  const t = o.thick ?? 0.55;
  const d = o.deep ?? 0.5;
  const seed = o.seed ?? 1;
  const tone = o.tone ?? PLAIN;
  const n = 14;
  // A quarter of an ellipse in (z, y): level at the wall, upright at the pier.
  const line = [...Array(n + 1).keys()].map((i): V2 => {
    const a = (i / n) * Math.PI * 0.5;
    return [-0.05 + (o.reach + 0.05) * Math.sin(a), o.high - o.rise * (1 - Math.cos(a))];
  });
  const top = (z: number): number => lerp(o.high + d * 1.1, o.high - o.rise * 0.52 + d, z / o.reach);
  const upper = line.map(([z]): V2 => [z, top(z)]);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [line[i], line[i + 1], upper[i + 1], upper[i]];
    out.sheet(o.slot ?? 'wall').face([a, b, c, e].map(([z, y]): V3 => [(s * t) / 2, y, z]), [s, 0, 0], tone);
  }
  const own = new Parts();
  sweep(own, bar(0.3, t + 0.07, 0.05), archTrack(line.map(([z, y]): V2 => [-z, y + 0.12])), { slot: 'trim', stones: 0.42, seed, tone });
  out.add(own, { yaw: Math.PI / 2 });
  sweep(out, coping(t, 0.26, 0.07), freeTrack([[0, top(0) - 0.01, -0.05], [0, top(o.reach / 2) - 0.01, o.reach / 2], [0, top(o.reach) - 0.01, o.reach + 0.04]], [0, 1, 0]), { slot: 'trim', stones: 0.9, seed: seed + 3, tone });
  return out;
}

export interface TurretOptions {
  r: number;
  high: number; // its wall, foot to walk
  sides?: number; // (20): 8 an octagon
  hung?: boolean; // it hangs from a corner on rings of corbels instead of standing on the ground
  batter?: number; // how far its foot spreads (0.25; none when it hangs)
  head?: 'battlements' | 'cone' | 'both' | 'none' | 'broken';
  cone?: number; // the height of its cap (r * 2.6)
  cover?: CoverKind;
  loops?: readonly { at: number; y: number; cross?: boolean }[]; // slits: where round it in degrees (0: +z, growing to its right as one looks at it), and how high
  strings?: readonly number[]; // heights of string courses round it
  out?: number; // how far its battlement stands out on corbels (0.45)
  from?: number; // degrees of it that are drawn: from...
  sweep?: number; // ...and how many (360)
  seed?: number;
  slot?: Slot;
  tone?: Tone;
}

/** A round or many-sided tower, seen from without, its middle on the origin. Cut slits into it, hang it on a corner, crown it. */
export function turret(o: TurretOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const n = o.sides ?? 20;
  const arc = ((o.sweep ?? 360) * Math.PI) / 180;
  const run = o.r * arc;
  const from = ((o.from ?? -180) * Math.PI) / 180;
  const x = (deg: number): number => {
    let a = (deg * Math.PI) / 180 - from;
    while (a < 0) a += Math.PI * 2;
    while (a > Math.PI * 2) a -= Math.PI * 2;
    return a * o.r - run / 2;
  };
  const flat = new Parts();
  const slits = (o.loops ?? []).map((l, i) => ({ l, w: loop({ sill: l.y, thick: 0.6, high: 1.3, cross: l.cross, seed: seed + i }) }));
  for (const { l, w } of slits) flat.add(w.parts, { at: [x(l.at), 0, 0] });
  const step = run / Math.max(1, Math.round((n * arc) / (Math.PI * 2)));
  wall(flat, { x0: -run / 2, x1: run / 2, y0: o.hung ? 0 : -0.05, y1: o.high, kinks: [...Array(Math.round(run / step) - 1).keys()].map((i) => -run / 2 + (i + 1) * step), holes: slits.map(({ l, w }) => w.front.map(([p, q]): V2 => [p + x(l.at), q])), slot: o.slot, cell: Math.max(1.2, step * 1.01), tone: o.tone });
  const round = [...Array(Math.round(run / step) * 2 + 1).keys()].map((i): V2 => [-run / 2 + (i * step) / 2, 0]);
  for (const y of o.strings ?? []) sweep(flat, moulding('string'), runTrack(round, y), { slot: 'trim', seed, tone: o.tone, stones: 0.9 });
  const head = o.head ?? 'battlements';
  const z = o.out ?? 0.45;
  if (head === 'battlements' || head === 'both' || head === 'broken') {
    flat.add(battlement({ long: run, out: z, wide: 1.05, gap: 0.6, seed: seed + 3, tone: o.tone, slot: o.slot, thick: 0.42, gone: head === 'broken' ? [[-run * 0.3, run * 0.12]] : undefined }), { at: [0, o.high, 0] });
  } else if (head === 'cone') sweep(flat, moulding('corniceRich', 0.42), runTrack(round, o.high - 0.42), { slot: 'trim', seed, tone: o.tone, stones: 0.8 });
  if (o.hung) {
    // rings that grow outward from a point on the corner: each a roll over a hollow
    const rows = Math.max(3, Math.round(o.r / 0.28));
    for (let i = 0; i < rows; i++) {
      const [p, q] = [o.r * (1 - ((i + 1) / rows) ** 1.25), o.r * (1 - (i / rows) ** 1.25)];
      const h = 0.27;
      sweep(flat, pen(p - o.r - 0.001, 0, 4).cove(q - o.r - 0.05, h * 0.55).roll(q - o.r - 0.03, h * 0.96, h * 0.2, 4).to(q - o.r, h).done(), runTrack(round, -h * (i + 1)), { slot: 'trim', seed: seed + i, tone: o.tone, stones: 0.7, wall: false });
    }
  }
  out.add(wind(flat, o.r, false), { yaw: from + arc / 2 });
  if (!o.hung && (o.batter ?? 0.25) > 0) {
    const b = o.batter ?? 0.25;
    out.bend(([px, y, pz]) => {
      const k = 1 + (b * clamp(1 - y / 1.9) ** 1.6) / o.r;
      return [px * k, y, pz * k];
    });
  }
  // its walk, and its cap
  const R = o.r + (head === 'cone' || head === 'none' ? 0 : z - 0.3);
  if (head !== 'cone') out.sheet('floor').face([...Array(n).keys()].map((i): V3 => [Math.sin((i / n) * Math.PI * 2) * R, o.high + 0.001, Math.cos((i / n) * Math.PI * 2) * R]), [0, 1, 0], o.tone);
  const cone = o.cone ?? o.r * 2.6;
  if (head === 'cone') out.add(spire({ r: o.r + 0.1, high: cone, sides: n, kind: o.cover, seed, tone: o.tone }), { at: [0, o.high + 0.02, 0] });
  if (head === 'both') {
    // a narrower drum behind the battlement, as at Pierrefonds, and the cap on that
    const own = turret({ ...o, r: o.r * 0.72, high: 2.4, head: 'cone', hung: false, batter: 0, strings: [], loops: [{ at: 0, y: 0.7 }, { at: 120, y: 0.7 }, { at: 240, y: 0.7 }], from: undefined, sweep: undefined, seed: seed + 9, cone: o.cone ?? o.r * 2.1 });
    out.add(own, { at: [0, o.high, 0] });
  }
  return out;
}
