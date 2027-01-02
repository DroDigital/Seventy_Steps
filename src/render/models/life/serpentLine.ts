/**
 * The line a serpent's body lies along on the ground (docs/BOSS_MOTION.md; asked for on 2026-12-28: no boss slides over it). A snake's
 * body goes where its neck went. So the track of its fore part is kept, point by point, and the rest of it is drawn along that: every
 * place of the ground is passed by every part of him in turn, and nothing of him goes sideways. The track is laid in waves, as such a
 * body goes, and a wave stays where it was laid; only the span between the trunk and the place it comes down at is free of the ground,
 * and that is where the next bend is made. Pushed back upon itself the body goes out behind the same way, its end before it. Pure
 * numbers in the body's own space, level: x its left, z ahead.
 */

import { SERPENT } from '../../../data/motion/motionTuning';
import { smooth } from './drift';

const MOST = 220; // points of a track that are kept
const BENT = 1.012; // how much longer his way along a bend is than the links that lie in it

/** A way over the ground from the trunk's foot out to the body's end, as it is to be walked by its joints. */
export interface Way {
  n: number;
  x: Float32Array;
  z: Float32Array;
  up: Float32Array; // how high the body is held off the ground there, metres
}
export const createWay = (): Way => ({ n: 0, x: new Float32Array(MOST * 2), z: new Float32Array(MOST * 2), up: new Float32Array(MOST * 2) });

export function addTo(way: Way, x: number, z: number, up: number): void {
  if (way.n >= way.x.length) return;
  way.x[way.n] = x;
  way.z[way.n] = z;
  way.up[way.n] = up;
  way.n++;
}

/** The track: from its oldest point to its newest, the one next to the trunk's foot. */
export interface Track {
  n: number;
  x: Float32Array;
  z: Float32Array;
  off: Float32Array; // how far the wave puts the body off it there, square to the way it runs: metres, + to the right of one who goes along it
  s: Float32Array; // how far along it that is, metres
  gone: number; // metres it has been laid since it was last begun: the wave grows with them
}
export const createTrack = (): Track => ({ n: 0, x: new Float32Array(MOST), z: new Float32Array(MOST), off: new Float32Array(MOST), s: new Float32Array(MOST), gone: 0 });

/** Where the points (x, z) are for a body that has gone on by (left, ahead) and turned by `yaw`. */
export function carried(x: Float32Array, z: Float32Array, n: number, left: number, ahead: number, yaw: number): void {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  for (let i = 0; i < n; i++) {
    const [px, pz] = [x[i], z[i]];
    x[i] = px * c - pz * s - left;
    z[i] = px * s + pz * c - ahead;
  }
}

export function carryTrack(t: Track, left: number, ahead: number, yaw: number): void {
  carried(t.x, t.z, t.n, left, ahead, yaw);
}

/** Begins the track anew along the joints (x, z), `count` of them from the trunk's foot out: as the body lies. */
export function beginTrack(t: Track, x: Float32Array, z: Float32Array, count: number): void {
  t.n = 0;
  t.gone = 0;
  let s = 0;
  const put = (px: number, pz: number): void => {
    if (t.n) s += Math.hypot(px - t.x[t.n - 1], pz - t.z[t.n - 1]);
    t.x[t.n] = px;
    t.z[t.n] = pz;
    t.off[t.n] = 0;
    t.s[t.n] = s;
    t.n++;
  };
  for (let i = count - 1; i > 0; i--) { // (a curve through them: the chords between the joints cut its bends)
    const [a, b, c, d] = [Math.min(count - 1, i + 1), i, i - 1, Math.max(0, i - 2)];
    const parts = Math.max(1, Math.round(Math.hypot(x[c] - x[b], z[c] - z[b]) / SERPENT.gap));
    for (let k = 0; k < parts; k++) {
      const u = k / parts;
      put(through(x[a], x[b], x[c], x[d], u), through(z[a], z[b], z[c], z[d], u));
    }
  }
  // the sharp bend under the trunk is let out as that leaves it: the rest of him would have to go round the same corner after it
  const { corner } = SERPENT;
  const front = t.s[t.n - 1];
  for (let again = 0; again < corner.rounds; again++) {
    for (let i = t.n - 2; i > 0; i--) {
      const by = 1 - smooth((front - t.s[i] - corner.within[0]) / (corner.within[1] - corner.within[0]));
      if (by <= 0) break;
      t.x[i] += (0.5 * (t.x[i + 1] + t.x[i - 1]) - t.x[i]) * by;
      t.z[i] += (0.5 * (t.z[i + 1] + t.z[i - 1]) - t.z[i]) * by;
    }
  }
}

/** The curve through `b` and `c`, that comes from `a` and goes on to `d`. */
const through = (a: number, b: number, c: number, d: number, u: number): number =>
  b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));

const waveAt = (s: number): number => Math.sin((s * 2 * Math.PI) / SERPENT.wave.long);

/** Lays the track on to where the trunk's foot (x, z) is now, or takes it up again where that has come back over it; `long`: how much of it the body needs. */
export function layTrack(t: Track, x: number, z: number, long: number, dt: number): void {
  while (t.n > 2 && Math.hypot(x - t.x[t.n - 2], z - t.z[t.n - 2]) < Math.hypot(t.x[t.n - 1] - t.x[t.n - 2], t.z[t.n - 1] - t.z[t.n - 2])) t.n--;
  let [dx, dz] = [x - t.x[t.n - 1], z - t.z[t.n - 1]];
  let far = Math.hypot(dx, dz);
  while (far > SERPENT.gap) {
    if (t.n === MOST) dropOld(t, 20);
    const by = SERPENT.gap / far;
    const last = t.n - 1;
    t.gone += SERPENT.gap;
    t.s[t.n] = t.s[last] + SERPENT.gap;
    t.x[t.n] = t.x[last] + dx * by;
    t.z[t.n] = t.z[last] + dz * by;
    t.off[t.n] = SERPENT.wave.wide * smooth(t.gone / SERPENT.wave.long) * waveAt(t.s[t.n]);
    t.n++;
    [dx, dz] = [x - t.x[t.n - 1], z - t.z[t.n - 1]];
    far = Math.hypot(dx, dz);
  }
  ease(t, x, z, dt);
  limber(t, x, z, dt);
  const front = t.s[t.n - 1] + far;
  while (t.n > 4 && front - t.s[1] > long + 2) dropOld(t, 1);
  while (front - t.s[0] < long && t.n < MOST) payOut(t);
}

function dropOld(t: Track, by: number): void {
  for (const a of [t.x, t.z, t.off, t.s]) a.copyWithin(0, by, t.n);
  t.n -= by;
}

/** The body is pushed back: its end finds a way on the way it lies, in the same waves. */
function payOut(t: Track): void {
  const k = Math.min(t.n - 1, Math.round(0.6 / SERPENT.gap));
  const [dx, dz] = [t.x[0] - t.x[k], t.z[0] - t.z[k]];
  const far = Math.hypot(dx, dz) || 1;
  for (const a of [t.x, t.z, t.off, t.s]) a.copyWithin(1, 0, t.n);
  t.x[0] = t.x[1] + (dx / far) * SERPENT.gap;
  t.z[0] = t.z[1] + (dz / far) * SERPENT.gap;
  t.s[0] = t.s[1] - SERPENT.gap;
  t.off[0] += (SERPENT.wave.wide * waveAt(t.s[0]) - t.off[0]) * 0.2;
  t.n++;
}

/** How much of the span between the trunk and the ground is behind a place `back` metres from the trunk's foot: 1 where the body lies. */
const down = (back: number): number => smooth(back / SERPENT.free);

/** What is free of the ground yet is drawn straight between the trunk and where the body lies: no corner is laid where he went off another way. */
function ease(t: Track, x: number, z: number, dt: number): void {
  const front = t.s[t.n - 1] + Math.hypot(x - t.x[t.n - 1], z - t.z[t.n - 1]);
  for (let again = 0; again < 3; again++) {
    for (let i = t.n - 1; i > 0; i--) {
      const back = front - t.s[i];
      if (back > SERPENT.free) break;
      const by = (1 - down(back)) * Math.min(1, SERPENT.eases * dt);
      const [nx, nz] = i === t.n - 1 ? [x, z] : [t.x[i + 1], t.z[i + 1]];
      t.x[i] += (0.5 * (nx + t.x[i - 1]) - t.x[i]) * by;
      t.z[i] += (0.5 * (nz + t.z[i - 1]) - t.z[i]) * by;
    }
  }
}

/**
 * Flesh as thick as his goes into no bend tighter than so far. Where he turns back upon himself the fore part of him, that is being laid
 * yet, goes round in a loop: two places of it that are to both sides of a bend are held as far apart as they are across the tightest one,
 * and none is drawn further from the next than it was laid. What lies further back than that stays where it lies.
 */
function limber(t: Track, x: number, z: number, dt: number): void {
  const { round, over, within, rounds, opens } = SERPENT.bent;
  const front = t.s[t.n - 1] + Math.hypot(x - t.x[t.n - 1], z - t.z[t.n - 1]);
  const by = 1 - Math.exp(-dt * opens);
  let from = t.n - 1;
  while (from > 0 && front - t.s[from] < within) from--;
  for (let again = 0; again < rounds; again++) {
    for (const k of over) {
      const least = 2 * round * Math.sin(Math.min(Math.PI / 2, (k * SERPENT.gap) / round));
      for (let i = from + 1; i + k < t.n; i++) {
        const [a, b] = [i - k, i + k];
        if (a < 0) continue;
        let [dx, dz] = [t.x[b] - t.x[a], t.z[b] - t.z[a]];
        let far = Math.hypot(dx, dz);
        if (far >= least) continue;
        // (he goes round to the side he is bent to already)
        const [ux, uz, vx, vz] = [t.x[i] - t.x[a], t.z[i] - t.z[a], t.x[b] - t.x[i], t.z[b] - t.z[i]];
        const side = ux * vz - uz * vx >= 0 ? 1 : -1;
        const [px, pz] = [ux - vx, uz - vz];
        const deep = Math.hypot(px, pz) || 1;
        const aside = (1 - far / (Math.hypot(ux, uz) + Math.hypot(vx, vz) || 1)) * 0.2 * least * side; // (the more, the straighter back it goes)
        [dx, dz] = [dx - (pz / deep) * aside, dz + (px / deep) * aside];
        far = Math.hypot(dx, dz) || 1;
        const push = ((least - Math.min(least, far)) / far) * by;
        const older = a > from ? 0.5 : 0;
        t.x[a] -= dx * push * older;
        t.z[a] -= dz * push * older;
        t.x[b] += dx * push * (1 - older);
        t.z[b] += dz * push * (1 - older);
      }
    }
    for (let i = t.n - 1; i > from; i--) {
      const [nx, nz, apart, own] = i === t.n - 1 ? [x, z, front - t.s[i], 1] : [t.x[i + 1], t.z[i + 1], t.s[i + 1] - t.s[i], 0.5];
      const [dx, dz] = [nx - t.x[i], nz - t.z[i]];
      const far = Math.hypot(dx, dz) || 1e-3;
      if (far <= apart) continue;
      const pull = ((far - apart) / far) * by;
      t.x[i] += dx * pull * own;
      t.z[i] += dz * pull * own;
      if (own === 1) continue;
      t.x[i + 1] -= dx * pull * 0.5;
      t.z[i + 1] -= dz * pull * 0.5;
    }
  }
}

/**
 * He leaps out of his coil: it is thrown open behind him, and trails out of the leap in one long bend. (Drawn out of it along the coil's
 * own line, as he goes at a crawl, he dragged a knot after him.) `outX`, `outZ`: which way he leaps; `by`: how much of it in this picture.
 */
export function throwOpen(t: Track, x: number, z: number, outX: number, outZ: number, by: number): void {
  const front = t.s[t.n - 1] + Math.hypot(x - t.x[t.n - 1], z - t.z[t.n - 1]);
  const { bends, eases } = SERPENT.flung;
  let [px, pz] = [x, z];
  for (let i = t.n - 1; i >= 0; i--) {
    const back = front - t.s[i];
    const part = back - (i + 1 < t.n ? front - t.s[i + 1] : 0);
    const round = bends * smooth(back / (front - t.s[0] || 1));
    const [c, s] = [Math.cos(round), Math.sin(round)];
    px -= (outX * c - outZ * s) * part;
    pz -= (outX * s + outZ * c) * part;
    const much = by * smooth(back / eases); // (the span under the trunk is made as it always is)
    t.x[i] += (px - t.x[i]) * much;
    t.z[i] += (pz - t.z[i]) * much;
  }
}

/** The way back along the track from the trunk's foot at (x, z), into `way`: from its `from`th point on (all of it). */
export function wayBack(t: Track, x: number, z: number, way: Way, from = t.n - 1): void {
  const front = t.s[t.n - 1] + Math.hypot(x - t.x[t.n - 1], z - t.z[t.n - 1]);
  for (let i = from; i >= 0; i--) {
    const back = front - t.s[i];
    const lies = down(back);
    const free = Math.min(1, back / (1.35 * SERPENT.free));
    // the way the track runs there, seen over what lies next to it to both sides, and how much of that is straight: in a bend of the track itself there is no room for a wave
    const [a, b] = [Math.max(0, i - SERPENT.wave.over), Math.min(t.n - 1, i + SERPENT.wave.over)];
    const [dx, dz] = [t.x[b] - t.x[a], t.z[b] - t.z[a]];
    const far = Math.hypot(dx, dz) || 1;
    const wide = (t.off[i] * lies * smooth((far / Math.max(1e-3, t.s[b] - t.s[a]) - 0.6) / 0.35)) / far;
    addTo(way, t.x[i] + dz * wide, t.z[i] - dx * wide, SERPENT.bears * 4 * free * (1 - free));
  }
}

/**
 * Sets joints down along `way`, whose first point is the trunk's foot: each as far on along it from the one before as its link is `long`,
 * level. (By the way itself and not as the crow flies: where it doubles back, as in a bend that is just begun, a joint would leap from the
 * one strand to the other.) Into (x, z) from the second on, and how high each is held into `up`. Past its end the way goes straight on.
 */
export function walkWay(way: Way, long: ArrayLike<number>, count: number, x: Float32Array, z: Float32Array, up: Float32Array): void {
  let k = 1;
  let rest = 0; // how far on from the way's point k - 1 the joint before is
  [x[0], z[0], up[0]] = [way.x[0], way.z[0], 0];
  for (let i = 1; i < count; i++) {
    rest += long[i - 1] * BENT;
    let part = Math.hypot(way.x[k] - way.x[k - 1], way.z[k] - way.z[k - 1]);
    while (rest > part && k < way.n - 1) {
      rest -= part;
      k++;
      part = Math.hypot(way.x[k] - way.x[k - 1], way.z[k] - way.z[k - 1]);
    }
    const from = rest > part ? Math.max(0, k - 3) : k - 1; // (past the end: on the way its last bit went)
    const [dx, dz] = [way.x[k] - way.x[from], way.z[k] - way.z[from]];
    const far = Math.hypot(dx, dz) || 1;
    const on = rest > part ? rest - part + far : rest;
    x[i] = way.x[from] + (dx / far) * on;
    z[i] = way.z[from] + (dz / far) * on;
    up[i] = rest > part ? 0 : way.up[k - 1] + (way.up[k] - way.up[k - 1]) * (rest / (part || 1));
  }
  // (a link cuts the bend it lies in: half of that is put on the outside of its ends, or its middle would go to and fro as he goes)
  let [bx, bz] = [x[0], z[0]];
  for (let i = 1; i + 1 < count; i++) {
    const [cx, cz] = [x[i], z[i]];
    x[i] += (cx - (bx + x[i + 1]) / 2) / 8;
    z[i] += (cz - (bz + z[i + 1]) / 2) / 8;
    [bx, bz] = [cx, cz];
  }
}
