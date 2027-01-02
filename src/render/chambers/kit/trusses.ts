/**
 * Roofs from beneath: the carpenter's trusses (king post, queen posts, hammerbeam, collar), the purlins on them, the rafters on those, and the boards or battens the roof's skin is nailed
 * to; a garret under its rafters and collars, its laths showing. A room is x across and z along, its middle the origin; its walls' heads are at `y`, its ridge runs along z.
 */

import { lerp, norm3, Parts, stream, sub3, type Tone, type V3 } from './mesh';
import { beam, block } from './stone';
import { boards, brace, hewn, pegs } from './timber';
import { bar } from './profile';
import { freeTrack, sweep } from './sweep';

export type TrussKind = 'king' | 'queen' | 'hammer' | 'collar' | 'tie';

export interface TrussOptions {
  kind: TrussKind;
  span: number;
  y: number; // the walls' heads
  rise: number; // from there to the ridge
  size?: number; // its tie-beam's breadth in metres (by the span, at most 0.42)
  seed?: number;
  tone?: Tone;
  z?: number; // where along the hall it stands (0)
}

/** One truss across the room. The upper faces of its rafters lie on the roof's slope. */
export function truss(out: Parts, o: TrussOptions): void {
  const [a, y, top, z] = [o.span / 2, o.y, o.y + o.rise, o.z ?? 0];
  const s = o.size ?? Math.min(0.42, 0.14 + o.span * 0.017);
  const seed = o.seed ?? 1;
  const c = { seed, tone: o.tone };
  const slope = norm3([a, o.rise, 0]);
  const on = (x: number, under: number): V3 => [x, y + o.rise * (1 - Math.abs(x) / a) - under, z]; // a point so far under the slope
  const deep = s * 1.15; // a rafter's depth
  const off = (deep / 2) / slope[0];
  for (const k of [-1, 1]) hewn(out, [k * (a + 0.02), y - off + 0.02, z], [k * s * 0.2, top - off - s * 0.1, z], s * 0.9, deep, { ...c, seed: seed + k, which: 'under', stop: 0.4, up: [-k * slope[1], slope[0], 0], ends: false });
  const peg = (x: number, h: number): void => {
    for (const k of [-1, 1]) pegs(out, [x, h, z + (k * s * 0.9) / 2], [0, 0, k], 0.08, o.tone);
  };
  if (o.kind === 'hammer') {
    // Short beams on curved braces from the wall, posts on their ends, and great arched braces up to a collar: the span leapt without a tie.
    const ham = a * 0.42;
    const low = y - o.rise * 0.34;
    for (const k of [-1, 1]) {
      const x = k * (a - ham);
      hewn(out, [k * (a + 0.05), y - s * 0.5, z], [x - k * s * 0.9, y - s * 0.5, z], s, s * 1.1, { ...c, seed: seed + 3 + k, which: 'under', stop: 0.25 });
      hewn(out, [x, y, z], [x, on(x, deep / slope[0] + 0.01)[1], z], s * 0.85, s * 0.85, { ...c, seed: seed + 5 + k, up: [0, 0, 1], ends: false });
      hewn(out, [k * (a - s * 0.3), low, z], [k * (a - s * 0.3), y - s, z], s * 0.75, s * 0.6, { ...c, seed: seed + 7 + k, up: [0, 0, 1], stop: 0.1 });
      arched(out, [k * (a - s * 0.6), low + 0.05, z], [x, y - s * 0.95, z], s * 0.55, s * 0.95, seed + 9 + k, o.tone);
      const ch = y + o.rise * 0.6;
      arched(out, [x - k * s * 0.3, y + 0.05, z], [0, ch, z], s * 0.55, s, seed + 11 + k, o.tone);
      peg(x, y - s * 0.5);
      block(out, [k * (a - 0.16), low - 0.3, z], [0.5, 0.32, s * 1.5], { slot: 'trim', seed: seed + 20 + k, bevel: 0.06, rough: 0.01, tone: o.tone });
      // a pendant under the hammerbeam's end
      sweep(out, bar(s * 0.68, s * 0.68, s * 0.1), freeTrack([[x, y - s * 1.0, z], [x, y - s * 1.25, z], [x, y - s * 1.5, z], [x, y - s * 1.9, z]], [0, 0, 1]), { slot: 'timber', seed, tone: o.tone, size: (q) => [1, 1.35, 1, 0.15][Math.min(3, Math.round(q / (s * 0.3)))] ?? 0.15, end: 'flat' });
    }
    const ch = y + o.rise * 0.62;
    const half = a * (1 - 0.62) - s * 0.3;
    hewn(out, [-half, ch, z], [half, ch, z], s * 0.85, s, { ...c, seed: seed + 15, which: 'under', stop: 0.3, ends: false });
    hewn(out, [0, ch + s * 0.5, z], [0, top - deep, z], s * 0.7, s * 0.7, { ...c, seed: seed + 16, up: [0, 0, 1], stop: 0.1, ends: false });
    return;
  }
  if (o.kind === 'collar') {
    const ch = y + o.rise * 0.52;
    const half = a * 0.48 - s * 0.2;
    hewn(out, [-half, ch, z], [half, ch, z], s * 0.8, s, { ...c, seed: seed + 15, which: 'under', stop: 0.3, ends: false });
    for (const k of [-1, 1]) brace(out, [k * (half + s * 0.2), ch - s * 0.4, z], [-k, 0, 0], a * 0.26, o.rise * 0.24, { w: s * 0.45, h: s * 0.7, curve: 0.08, seed: seed + k, tone: o.tone });
    return;
  }
  hewn(out, [-a - 0.12, y - s * 0.6, z], [a + 0.12, y - s * 0.6, z], s, s * 1.2, { ...c, seed: seed + 2, which: 'under', stop: 0.45, sag: o.span * 0.003, ends: false });
  if (o.kind === 'tie') return;
  if (o.kind === 'king') {
    // The post hangs from the rafters and holds the tie up; struts go from its foot to the rafters' middles.
    hewn(out, [0, y - 0.02, z], [0, top - s * 0.2, z], s * 0.85, s * 0.85, { ...c, seed: seed + 4, up: [0, 0, 1], stop: o.rise * 0.2, ends: false });
    for (const k of [-1, 1]) {
      block(out, [k * s * 0.5, y + 0.02, z], [s * 0.3, o.rise * 0.13, s * 0.8], { slot: 'timber', seed: seed + 6 + k, bevel: 0.03, tone: o.tone });
      hewn(out, [k * s * 0.35, y + o.rise * 0.1, z], on(k * a * 0.5, deep / slope[0] * 0.9), s * 0.62, s * 0.62, { ...c, seed: seed + 8 + k, stop: 0.12, ends: false });
    }
    // an iron strap under the tie holds it to the post
    for (const q of [-1, 1]) block(out, [0, y - s * 1.24, z + (q * s) / 2 + q * 0.004], [0.06, s * 1.24 + o.rise * 0.16, 0.009], { slot: 'iron', bevel: 0.002, rough: 0, seed, tone: o.tone });
    block(out, [0, y - s * 1.24, z], [0.06, 0.012, s + 0.02], { slot: 'iron', bevel: 0.002, rough: 0, seed, tone: o.tone });
    peg(0, y + o.rise * 0.06);
    return;
  }
  const x = a * 0.42;
  const head = on(x, deep / slope[0])[1];
  for (const k of [-1, 1]) {
    hewn(out, [k * x, y, z], [k * x, head + s * 0.25, z], s * 0.8, s * 0.8, { ...c, seed: seed + 4 + k, up: [0, 0, 1], stop: 0.25, ends: false });
    brace(out, [k * (x - s * 0.3), head - s * 0.5, z], [-k, 0, 0], x * 0.55, o.rise * 0.24, { w: s * 0.45, h: s * 0.7, curve: 0.07, seed: seed + 9 + k, tone: o.tone });
    hewn(out, [k * (x + s * 0.3), y + 0.06, z], on(k * a * 0.72, deep / slope[0] * 0.9), s * 0.5, s * 0.55, { ...c, seed: seed + 14 + k, stop: 0.1, ends: false });
    peg(k * x, head - s * 0.5);
  }
  hewn(out, [-x - s * 0.3, head - s * 0.5, z], [x + s * 0.3, head - s * 0.5, z], s * 0.75, s * 0.9, { ...c, seed: seed + 11, which: 'under', stop: 0.35, ends: false });
}

/** A brace bent in a quarter round from a, by the wall, up to b under the beam. */
function arched(out: Parts, a: V3, b: V3, w: number, h: number, seed: number, tone?: Tone): void {
  const n = 9;
  const pts = [...Array(n + 1).keys()].map((i): V3 => {
    const t = (i / n) * (Math.PI / 2);
    const [u, v] = [1 - Math.cos(t), Math.sin(t)];
    return [lerp(a[0], b[0], u) * 0.5 + lerp(a[0], b[0], i / n) * 0.5, lerp(a[1], b[1], v) * 0.5 + lerp(a[1], b[1], i / n) * 0.5, a[2]];
  });
  const side: V3 = [0, 0, 1];
  sweep(out, { closed: true, knots: [[w / 2, -h / 2], [w / 2, h / 2 - 0.02], [w / 2 - 0.02, h / 2], [-w / 2 + 0.02, h / 2], [-w / 2, h / 2 - 0.02], [-w / 2, -h / 2]].map(([x, y]) => ({ x, y, soft: false })) }, {
    at: pts, x: pts.slice(1).map(() => side), y: pts.slice(1).map((p, i) => {
      const d = norm3(sub3(p, pts[i]));
      const s = Math.sign(a[0] - b[0]) || 1;
      return [-d[1] * -s, d[0] * -s, 0] as V3;
    }), closed: false, soft: 40,
  }, { slot: 'timber', seed, tone });
}

export interface TimberRoofOptions {
  wide: number;
  long: number;
  y: number;
  rise: number;
  kind?: TrussKind; // ('king')
  every?: number; // metres from truss to truss (3.2)
  rafters?: number; // metres from rafter to rafter (0.55)
  skin?: 'boards' | 'battens' | 'none'; // what lies over them: close boards, or the battens and the undersides of the slates ('boards')
  size?: number;
  holes?: readonly { x: number; z: number; r: number }[];
  ends?: boolean; // a truss against each end wall (false)
  seed?: number;
  tone?: Tone;
}

/** A pitched roof over a hall, as seen by one who stands in it. Its skin lies at the slope from (wide/2, y) to (0, y + rise). */
export function timberRoof(o: TimberRoofOptions): Parts {
  const out = new Parts();
  const seed = o.seed ?? 1;
  const r = stream(seed * 19);
  const a = o.wide / 2;
  const n = Math.max(1, Math.round(o.long / (o.every ?? 3.2)));
  const s = o.size ?? Math.min(0.42, 0.14 + o.wide * 0.017);
  const slope = Math.hypot(a, o.rise);
  const [cos, sin] = [a / slope, o.rise / slope];
  const [rw, rd] = [0.085, 0.12]; // a common rafter
  const [pw, pd] = [s * 0.62, s * 0.7]; // a purlin
  // From the skin down: rafters, purlins, and under both the trusses.
  const under = (rd + pd) / cos;
  for (let i = 0; i <= n; i++) {
    if ((i === 0 || i === n) && !o.ends) continue;
    truss(out, { kind: o.kind ?? 'king', span: o.wide, y: o.y - under + 0.02, rise: o.rise, size: s, seed: seed * 7 + i * 31, tone: o.tone, z: -o.long / 2 + (o.long * i) / n });
  }
  const at = (k: number, t: number, down: number, z: number): V3 => [k * (a * (1 - t) - sin * down), o.y + o.rise * t - cos * down, z]; // t up the slope, `down` square under it
  for (const k of [-1, 1]) for (const t of [0.34, 0.68]) hewn(out, at(k, t, rd + pd / 2, -o.long / 2 - 0.1), at(k, t, rd + pd / 2, o.long / 2 + 0.1), pw, pd, { seed: seed + k * 3 + t * 10, tone: o.tone, which: 'under', stop: 0.4, up: [k * sin, cos, 0], ends: false });
  beam(out, [0, o.y + o.rise - 0.16, -o.long / 2 - 0.1], [0, o.y + o.rise - 0.16, o.long / 2 + 0.1], 0.06, 0.24, { seed: seed + 40, tone: o.tone });
  const gone = (k: number, t: number, z: number): boolean => (o.holes ?? []).some((h) => Math.hypot(k * a * (1 - t) - h.x, z - h.z) < h.r);
  const m = Math.max(1, Math.round(o.long / (o.rafters ?? 0.55)));
  for (const k of [-1, 1]) for (let i = 0; i <= m; i++) {
    const z = -o.long / 2 + (o.long * i) / m + (i && i < m ? (r() - 0.5) * 0.05 : 0);
    const hole = (o.holes ?? []).find((h) => Math.abs(h.z - z) < h.r * 0.45 && Math.sign(h.x || 1) === k && r() < 0.75);
    const spans: [number, number][] = hole ? [[-0.02, 1 - (Math.abs(hole.x) + hole.r * 0.8) / a], [1 - (Math.abs(hole.x) - hole.r * (0.5 + r() * 0.4)) / a, 1]] : [[-0.02, 1]];
    for (const [t0, t1] of spans) if (t1 - t0 > 0.05) beam(out, at(k, t0, rd / 2 + 0.001, z), at(k, Math.min(0.995, t1), rd / 2 + 0.001, z), rw, rd, { up: [k * sin, cos, 0], seed: seed * 61 + i * 3 + k, bevel: 0.007, rough: 0.005, tone: o.tone, skip: ['+y'] });
  }
  const skin = o.skin ?? 'boards';
  if (skin !== 'none') for (const k of [-1, 1]) {
    const own = new Parts();
    if (skin === 'boards') {
      own.add(boards({ wide: slope, long: o.long + 0.2, board: 0.21, thick: 0.024, seed: seed + 6 + k, tone: o.tone, gone: o.holes ? (x, z) => gone(k, x / slope + 0.5, -k * z) : undefined }));
    } else {
      const q = Math.round(slope / 0.3);
      for (let i = 0; i <= q; i++) beam(own, [-slope / 2 + (slope * i) / q, -0.012, -o.long / 2 - 0.1], [-slope / 2 + (slope * i) / q, -0.012, o.long / 2 + 0.1], 0.045, 0.024, { slot: 'board', seed: seed + i, bevel: 0, tone: o.tone, skip: ['-z', '+z'] });
      for (let i = 0; i < q; i++) own.sheet('roof').face([[-slope / 2 + (slope * i) / q, 0.01, -o.long / 2 - 0.1], [-slope / 2 + (slope * (i + 1)) / q + 0.04, 0.03, -o.long / 2 - 0.1], [-slope / 2 + (slope * (i + 1)) / q + 0.04, 0.03, o.long / 2 + 0.1], [-slope / 2 + (slope * i) / q, 0.01, o.long / 2 + 0.1]], norm3([0.06, -1, 0]), o.tone, 0.62);
    }
    // its x goes up the slope from the eaves: laid over a's side by a turn about z
    out.add(own, { at: [k * (a / 2), o.y + o.rise / 2, 0], roll: Math.atan2(o.rise, a), yaw: k > 0 ? Math.PI : 0 });
  }
  return out;
}

export interface GarretOptions {
  wide: number;
  long: number;
  y: number; // the eaves' height over the floor
  rise: number; // from there to the ridge
  collars?: number | null; // how high, as a share of the rise (0.56); null: none
  every?: number; // metres from rafter to rafter (0.72)
  lathed?: boolean; // a few laths hang where it was once plastered
  holes?: TimberRoofOptions['holes'];
  seed?: number;
  tone?: Tone;
}

/** A garret: close rafters, a collar to every pair, boards with the nails of the shingles through them, and where it was once plastered a few laths hanging. */
export function garret(o: GarretOptions): Parts {
  const out = timberRoof({ wide: o.wide, long: o.long, y: o.y, rise: o.rise, kind: 'tie', every: 999, rafters: o.every ?? 0.72, skin: 'boards', size: 0.2, holes: o.holes, seed: o.seed, tone: o.tone });
  const seed = o.seed ?? 1;
  const r = stream(seed * 23);
  const a = o.wide / 2;
  const n = Math.max(1, Math.round(o.long / (o.every ?? 0.72)));
  const t = o.collars === undefined ? 0.56 : o.collars;
  if (t !== null) for (let i = 1; i < n; i += 2) {
    const z = -o.long / 2 + (o.long * i) / n + 0.09;
    const half = a * (1 - t);
    beam(out, [-half, o.y + o.rise * t - 0.02, z], [half, o.y + o.rise * t - 0.02 + (r() - 0.5) * 0.05, z], 0.05, 0.13, { seed: seed * 3 + i, tone: o.tone, rough: 0.006 });
  }
  if (o.lathed) {
    const slope = Math.hypot(a, o.rise);
    const [cos, sin] = [a / slope, o.rise / slope];
    for (const k of [-1, 1]) for (let i = 0; i < 34; i++) {
      const s = 0.25 + i * 0.045;
      if (r() < 0.3) continue;
      const z0 = -o.long / 2 + r() * o.long * 0.2;
      const z1 = z0 + 1.2 + r() * o.long * 0.3;
      const p = (z: number): V3 => [k * (a - cos * s - sin * 0.128), o.y + sin * s - cos * 0.128, z];
      beam(out, p(z0), p(Math.min(o.long / 2, z1)), 0.033, 0.007, { up: [k * sin, cos, 0], slot: 'board', seed: seed + i * 3 + k, bevel: 0, rough: 0.003, vary: 0.2, tone: o.tone });
    }
  }
  return out;
}

/** A gable's head over a wall's: give it to `wall` as `y1`, with the kink at 0. */
export const gableHead = (wide: number, y: number, rise: number): { y1: (u: number) => number; kinks: number[] } => ({ y1: (u) => y + rise * Math.max(0, 1 - Math.abs(u) / (wide / 2)), kinks: [0] });
