/**
 * How a long coat or a skirt lies on somebody who sits on a chair (2026-12-29; gown.ts, for whoever's act says what they sit on): not lifted over the legs, as it is over a knee
 * that comes up under it, but sat upon. In front it comes from the belt down into the lap, lies on the thighs, goes over the knees and hangs from them, straight; behind it lies on
 * the seat, comes over the edge of it and hangs there; at the sides it falls off the thighs and a little over the chair. Every length of it is as long as it was cut: a point is so
 * far along its way as it is from the belt when its wearer stands. So the front of a hem rises when one sits down, and its back does not.
 * Pure: no Three.js; places are in the world, in metres.
 */

/** What somebody sits on: the middle of the seat, its top, how it is turned (yaw 0 looks to +z), half its breadth, and how far it goes ahead of its middle. */
export interface Seat {
  x: number;
  y: number;
  z: number;
  yaw: number;
  half: number;
  ahead: number;
}

export const LAP = {
  thigh: 0.078, // how far over the middle line of a thigh the cloth lies on it
  knee: 0.088, // and before the middle of a knee
  dips: 0.022, // how much lower it lies between the two
  falls: 0.02, // how far it hangs down beside the chair where it is sat on
  shin: 0.062, // it hangs no nearer to the middle of a shin than this
  calf: 0.07,
  instep: 0.035, // how far over the middle of an ankle a shoe holds up what comes down on it,
  shoe: 0.13, // and how far ahead of it
  round: 0.05, // how round it goes over an edge
  over: 0.012, // its own thickness on the seat
} as const;

type P2 = readonly [out: number, y: number];

/** The place `s` along a way through the points `via`, its corners rounded; past the last it goes straight down. */
function along(via: readonly P2[], s: number): P2 {
  const at = (d: number): P2 => {
    let left = d;
    for (let i = 0; i + 1 < via.length; i++) {
      const [a, b] = [via[i], via[i + 1]];
      const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (left <= long) return [a[0] + ((b[0] - a[0]) * left) / long, a[1] + ((b[1] - a[1]) * left) / long];
      left -= long;
    }
    const end = via[via.length - 1];
    return [end[0], end[1] - left];
  };
  if (s <= 0) return via[0];
  const r = Math.min(LAP.round, s);
  const [a, b, c] = [at(s - r), at(s), at(s + r)];
  return [(a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4];
}

export interface Lap {
  columns: number;
  rows: number;
  down: Float32Array; // from each point to the next one below it, as it was cut
  hips: Float32Array; // the middles of the hip, the knee and the ankle, right (0 to 8) and left (9 to 17)
  size: number;
}

/**
 * Lays all the columns of `at` below their first points, which are sewn on. (fx, fz): the way their wearer faces.
 */
export function layOnLap(at: Float32Array, lap: Lap, seat: Seat, fx: number, fz: number): void {
  const { columns, rows, hips, size } = lap;
  const [sx, sz] = [fz, -fx]; // to their left
  let [mx, mz] = [0, 0];
  for (let c = 0; c < columns; c++) {
    mx += at[3 * c * rows] / columns;
    mz += at[3 * c * rows + 2] / columns;
  }
  const [cx, cz] = [Math.sin(seat.yaw), Math.cos(seat.yaw)];
  const top = seat.y + LAP.over;
  for (let c = 0; c < columns; c++) {
    const a = ((c + 0.5) / columns) * 2 * Math.PI;
    const [side, front] = [Math.sin(a), Math.cos(a)];
    const first = 3 * c * rows;
    const l = Math.min(1, Math.max(0, 0.5 + side * 1.4)); // whose thigh it lies on: 0 the right, 1 the left
    const joint = (i: number): readonly [out: number, y: number, aside: number] => {
      const [x, y, z] = [0, 1, 2].map((n) => hips[3 * i + n] * (1 - l) + hips[9 + 3 * i + n] * l);
      return [(x - mx) * fx + (z - mz) * fz, y, (x - mx) * sx + (z - mz) * sz];
    };
    const [hip, knee, ankle] = [joint(0), joint(1), joint(2)];
    const out0 = (at[first] - mx) * fx + (at[first + 2] - mz) * fz;
    const y0 = at[first + 1];
    // In front: into the lap, along the thigh, over the knee, down. (A line over the middle of the thigh, and what is between the two a little lower.)
    const lean = Math.atan2(knee[1] - hip[1], knee[0] - hip[0]);
    const [nx, ny] = [-Math.sin(lean), Math.cos(lean)];
    const dip = LAP.dips * size * Math.max(0, 1 - Math.abs(side) / 0.5);
    const thigh = LAP.thigh * size;
    const crease = Math.max(Math.abs(out0) + 0.015 * size, hip[0] + 0.11 * size);
    const onThigh = (o: number): number => hip[1] + (o - hip[0]) * Math.tan(lean) + thigh / Math.cos(lean) - dip;
    const before = Math.max(knee[0] + LAP.knee * size, ankle[0] + LAP.shin * size * 0.9) - dip * 0.8;
    const instep = ankle[1] + LAP.instep * size;
    const overShoe = Math.min(1, Math.max(0, (ankle[0] + LAP.shoe * size - before) / (0.06 * size))); // (with the feet drawn back there is none under it)
    const upper: P2[] = [[Math.abs(out0), y0], [crease, onThigh(crease) + 0.01 * size], [knee[0] + nx * thigh * 0.4, knee[1] + ny * thigh - dip], [before, knee[1] - 0.01 * size]];
    // Behind: down on the seat, over it to its edge, and down from there, before or behind the calf as it comes.
    const facing = fx * cx + fz * cz;
    const across = Math.abs(fx * cz - fz * cx);
    const [ox, oz] = [mx - seat.x, mz - seat.z];
    const [mAhead, mSide] = [ox * cx + oz * cz, ox * cz - oz * cx];
    const wayAcross = fx * cz - fz * cx;
    const toFront = facing > 0.05 ? (seat.ahead - mAhead) / facing : Infinity;
    const toSide = across > 0.05 ? (seat.half - Math.sign(wayAcross) * mSide) / across : Infinity;
    const edge = Math.max(0.05 * size, Math.min(toFront, toSide)) + 0.012;
    const behind = -Math.abs(out0);
    const hangs = Math.min(edge, Math.max(Math.min(knee[0], ankle[0]) - LAP.calf * size, 0.04 * size));
    const lower: P2[] = [[behind, y0], [behind * 1.02, top], [edge, top], [hangs, top - 0.09 * size]];
    // Between them, at the sides: both ways at once, the more of one the more it faces it; and off the thigh it falls.
    const u = 0.5 - 0.5 * front;
    const share = u * u * (3 - 2 * u);
    let s = 0;
    const sideAt = (at[first] - mx) * sx + (at[first + 2] - mz) * sz;
    for (let k = 1; k < rows; k++) {
      s += lap.down[c * rows + k - 1] * size;
      const [p, q] = [along(upper, s), along(lower, s)];
      const short = Math.max(0, instep - p[1]) * overShoe; // what would hang down before the shoe lies on it, and forward along it
      const o = p[0] + short * 0.9 + (q[0] - p[0] - short * 0.9) * share;
      let y = p[1] + short * 0.8 + (q[1] - p[1] - short * 0.8) * share;
      const lapped = Math.min(1, Math.max(0, (s - 0.05 * size) / (0.18 * size))) * Math.min(1, Math.max(0, (0.75 * size - s) / (0.2 * size))); // on the way along the thigh
      y -= LAP.falls * size * side ** 4 * lapped;
      const broad = knee[2] === 0 ? 0 : Math.abs(knee[2]);
      const wide = Math.max(Math.abs(sideAt), Math.abs(side) * (broad + 0.125 * size) * 1.06);
      const x = Math.sign(side) * (Math.abs(sideAt) + (wide - Math.abs(sideAt)) * Math.min(1, s / (0.3 * size)));
      const i = first + 3 * k;
      at[i] = mx + fx * o + sx * x;
      at[i + 1] = y;
      at[i + 2] = mz + fz * o + sz * x;
    }
  }
}

/** Brings every point that lies on the seat (`cut` says where each belongs) and has sunk into it back onto it. What hangs from it, and is drawn in under it by a heel, is let be. */
export function offTheSeat(points: Float32Array, cut: Float32Array, seat: Seat): void {
  const [cx, cz] = [Math.sin(seat.yaw), Math.cos(seat.yaw)];
  for (let i = 0; i < points.length; i += 3) {
    if (cut[i + 1] < seat.y) continue;
    const [dx, dy, dz] = [points[i] - seat.x, points[i + 1] - seat.y, points[i + 2] - seat.z];
    if (dy > LAP.over || dy < -0.05) continue;
    const [ahead, aside] = [dx * cx + dz * cz, Math.abs(dx * cz - dz * cx)];
    if (ahead < seat.ahead && ahead > -seat.ahead - 0.05 && aside < seat.half) points[i + 1] = seat.y + LAP.over;
  }
}
