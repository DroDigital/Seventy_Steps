/**
 * The body of what is seen in the night sky (docs/OUTSIDENESS.md 4): lines that leave one point among the stars, branch, and end each in a curl so fine that
 * from here it is a star. Every line is a curve that carries its children; what moves it is its curvature alone, so nothing of it ever bends like a stick: a curl
 * opens from its root to its tip, each line a little after the one that carries it, and a slow current runs out along all of them.
 *
 * And each can be turned to look at whoever looks: then it lies along his own line of sight, behind its tip, and of all its length only the tip is seen. That is
 * what a star is. So the thing comes out of the stars by turning away from him, and goes back into them by turning to him.
 *
 * Pure numbers, without Three.js. Its axes: z toward the point, y up, x to the right of whoever looks at it, who stands at 0. `pose` lays every node for a moment
 * and hands the lines over from the farthest to the nearest (`drawn`), as they have to be drawn.
 */

/** How far off the point lies, in the body's own measure: what comes nearer comes nearer by a share of this. */
export const POINT_AT = 100;

interface Line {
  parent: number; // the line that carries it (-1: it leaves the point itself)
  at: number; // ...and at which of that one's nodes
  level: number;
  first: number;
  count: number;
  length: number;
  side: number; // 1: on the outer side of its parent's bend, and bending the other way; -1: on the inner side
  cosLean: number; // the angle at which it leaves
  sinLean: number;
  cosRoll: number; // how far it is turned out of its parent's plane
  sinRoll: number;
  bend: number; // radians it turns along its first half...
  sweep: number; // ...along its second...
  curl: number; // ...and at its end when it lies open
  shut: number; // and how many more when it is rolled up
  twist: number; // radians it winds about itself
  radius: number;
  seed: number;
  late: number; // 0..1: when it stirs
}

/** What leaves the point: in which direction (degrees from straight up, clockwise), how steeply away from the way to him, how long, how it bends. Written by hand: this is the composition. */
interface Limb { az: number; tilt: number; length: number; bend: number; sweep: number; curl: number; twist: number; radius: number; late: number; kin: number }
const LIMBS: readonly Limb[] = [
  { az: -72, tilt: 74, length: 150, bend: 0.75, sweep: 0.9, curl: 2.6, twist: 0.9, radius: 1.15, late: 0.05, kin: 10 }, // the long one to the left, and down over the roofs
  { az: 68, tilt: 66, length: 128, bend: 0.6, sweep: 1.1, curl: -3.0, twist: -0.8, radius: 1.0, late: 0.2, kin: 9 },
  { az: -24, tilt: 60, length: 138, bend: 0.5, sweep: 0.7, curl: 2.2, twist: -0.5, radius: 1.05, late: 0.12, kin: 9 }, // over one's head
  { az: 26, tilt: 70, length: 112, bend: 0.95, sweep: 0.6, curl: -2.6, twist: 0.6, radius: 0.9, late: 0.3, kin: 8 },
  { az: -122, tilt: 64, length: 104, bend: 0.5, sweep: 0.8, curl: -3.2, twist: -1.0, radius: 0.85, late: 0.26, kin: 8 },
  { az: 122, tilt: 72, length: 116, bend: 0.7, sweep: 0.8, curl: 3.1, twist: 1.0, radius: 0.9, late: 0.16, kin: 9 },
  { az: 176, tilt: 42, length: 96, bend: 0.15, sweep: 0.35, curl: 1.6, twist: 0.3, radius: 0.6, late: 0.42, kin: 6 }, // the one that comes down for him
  { az: -160, tilt: 78, length: 70, bend: 0.8, sweep: 0.9, curl: 3.4, twist: 0.7, radius: 0.5, late: 0.5, kin: 5 },
  { az: -48, tilt: 82, length: 84, bend: 1.1, sweep: 0.8, curl: -3.4, twist: 0.5, radius: 0.55, late: 0.45, kin: 6 },
  { az: 96, tilt: 80, length: 76, bend: 0.9, sweep: 1.0, curl: 3.6, twist: -0.6, radius: 0.5, late: 0.55, kin: 5 },
  { az: 4, tilt: 80, length: 74, bend: 1.0, sweep: 0.9, curl: 3.2, twist: -0.7, radius: 0.5, late: 0.5, kin: 5 },
];

const NODES = [34, 22, 15] as const; // along a line of each level
const KIN = [0, 7, 0] as const; // how many a line of a level carries (the limbs' own number stands above)
const DENSER = 1.45; // how much closer together a line's nodes lie toward its end, where it curls

/** Floats to a node, as it is handed over: where (3), how thick; which way it runs there (3), how far its line has opened; how far along its line (0..1), its level, a number of its line's own, how far from the tip. */
export const NODE = 12;

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ClaimBody {
  lines: readonly Line[];
  nodes: number;
  /** Every node, line after line, the farthest line first: NODE floats each. */
  drawn: Float32Array;
  /** Every line's tip: where (3), how much of it he sees end-on (0..1), and a number of its own, its level, how thick it is at its root, its line's `late`. */
  tips: Float32Array;
}

export const TIP = 8;

const along = (i: number, n: number): number => 1 - (1 - i / (n - 1)) ** DENSER;

interface Made extends ClaimBody {
  place: Float32Array; // of each node where it lies...
  way: Float32Array; // ...the way the line runs there...
  side: Float32Array; // ...and the side toward which it bends
  us: Float32Array[]; // where the nodes of a line of each level lie along it
  order: Uint16Array;
  far: Float32Array;
}

export function claimBody(seed = 7): ClaimBody {
  const r = random(seed);
  const spread = (a: number, b: number): number => a + (b - a) * r();
  const lines: Line[] = [];
  let nodes = 0;
  const add = (l: Omit<Line, 'first' | 'count' | 'cosLean' | 'sinLean' | 'cosRoll' | 'sinRoll'> & { lean: number; roll: number }): number => {
    const count = NODES[l.level]!;
    const { lean, roll, ...rest } = l;
    lines.push({ ...rest, cosLean: Math.cos(lean), sinLean: Math.sin(lean), cosRoll: Math.cos(roll), sinRoll: Math.sin(roll), first: nodes, count });
    nodes += count;
    return lines.length - 1;
  };
  const grow = (parent: number, kin: number): void => {
    const p = lines[parent]!;
    if (p.level >= NODES.length - 1) return;
    for (let k = 0; k < kin; k++) {
      const u = 0.14 + (0.78 * (k + 0.5 * spread(0.2, 1.4))) / kin;
      const at = Math.min(p.count - 3, Math.max(1, Math.round((1 - (1 - u) ** (1 / DENSER)) * (p.count - 1))));
      const level = p.level + 1;
      const child = add({
        parent, at, level,
        side: k % 2 === 0 ? 1 : -1,
        length: p.length * spread(0.34, 0.66) * (1.1 - 0.55 * u),
        lean: spread(0.3, 0.62),
        roll: spread(-0.7, 0.7),
        bend: spread(0.3, 1.1),
        sweep: spread(0.5, 1.5),
        curl: spread(1.8, 4.4),
        shut: spread(7, 12),
        twist: spread(-0.9, 0.9),
        radius: p.radius * spread(0.42, 0.6) * (1 - 0.45 * u),
        seed: r(),
        late: Math.min(1, p.late + 0.12 + 0.22 * u + spread(0, 0.1)),
      });
      grow(child, KIN[level]!);
    }
  };
  for (const l of LIMBS) {
    const i = add({
      parent: -1, at: 0, level: 0, side: 1, length: l.length, lean: (l.tilt * Math.PI) / 180, roll: (l.az * Math.PI) / 180, bend: l.bend, sweep: l.sweep,
      curl: l.curl, shut: 6, twist: l.twist, radius: l.radius, seed: r(), late: l.late,
    });
    grow(i, l.kin);
  }
  const body: Made = {
    lines, nodes, drawn: new Float32Array((nodes + 1) * NODE), tips: new Float32Array(lines.length * TIP),
    place: new Float32Array(nodes * 4), way: new Float32Array(nodes * 4), side: new Float32Array(nodes * 3),
    us: NODES.map((n) => Float32Array.from({ length: n }, (_, i) => along(i, n))), order: Uint16Array.from(lines, (_, i) => i), far: new Float32Array(lines.length),
  };
  return body;
}

export interface ClaimPose {
  time: number; // seconds: what sways it
  open: number; // 0: every curl shut; 1: all open
  near: number; // 0..1 of the way between the point and whoever looks
  turned: number; // 1: every line looks at him, and is its tip; 0: none does
}

const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));

/** Lays every node for a moment. Parents come before their children in `lines`, so one walk is enough. */
export function pose(of: ClaimBody, now: ClaimPose): void {
  const { lines, place, way, side, us, order, far, drawn, tips } = of as Made;
  const t = now.time;
  const gone = now.near * POINT_AT;
  for (let k = 0; k < lines.length; k++) {
    const l = lines[k]!;
    const c = l.cosLean;
    const s = l.sinLean;
    let px = 0;
    let py = 0;
    let pz = POINT_AT;
    let tx: number;
    let ty: number;
    let tz: number;
    let nx: number;
    let ny: number;
    let nz: number;
    if (l.parent < 0) {
      tx = l.sinRoll * s;
      ty = l.cosRoll * s;
      tz = -c;
      nx = -l.sinRoll * c;
      ny = -l.cosRoll * c; // toward whoever looks
      nz = -s;
    } else {
      const j = lines[l.parent]!.first + l.at;
      px = place[j * 4]!;
      py = place[j * 4 + 1]!;
      pz = place[j * 4 + 2]!;
      const ux = way[j * 4]!;
      const uy = way[j * 4 + 1]!;
      const uz = way[j * 4 + 2]!;
      const vx = side[j * 3]! * l.side;
      const vy = side[j * 3 + 1]! * l.side;
      const vz = side[j * 3 + 2]! * l.side;
      tx = ux * c - vx * s;
      ty = uy * c - vy * s;
      tz = uz * c - vz * s;
      const mx = -vx * c - ux * s;
      const my = -vy * c - uy * s;
      const mz = -vz * c - uz * s;
      nx = mx * l.cosRoll + (ty * mz - tz * my) * l.sinRoll;
      ny = my * l.cosRoll + (tz * mx - tx * mz) * l.sinRoll;
      nz = mz * l.cosRoll + (tx * my - ty * mx) * l.sinRoll;
    }
    const opened = ease((now.open * 1.75 - l.late) / 0.75);
    const breath = Math.sin(t * 0.42 - l.late * 3 + l.seed * 2.1);
    const curl = l.curl + Math.sign(l.curl) * l.shut * (1 - opened) + 0.22 * breath;
    const bend = l.bend + 0.07 * Math.sin(t * 0.23 + l.seed * 6.3);
    const u = us[l.level]!;
    for (let i = 0; i < l.count; i++) {
      if (i) {
        const du = u[i]! - u[i - 1]!;
        const m = u[i - 1]! + du / 2;
        const wave = 0.5 * Math.sin(6.3 * (m * 1.1 - t * 0.075) + l.seed * 6.3) * m;
        const turn = (bend * 2 * (1 - m) + l.sweep * 2 * m + curl * 5 * m * m * m * m + wave) * du;
        const wind = l.twist * du;
        const ca = Math.cos(turn);
        const sa = Math.sin(turn);
        const cw = Math.cos(wind);
        const sw = Math.sin(wind);
        const bx = ty * nz - tz * ny;
        const by = tz * nx - tx * nz;
        const bz = tx * ny - ty * nx;
        const half = l.length * du * 0.5;
        px += tx * half;
        py += ty * half;
        pz += tz * half;
        const ox = tx;
        const oy = ty;
        const oz = tz;
        tx = ox * ca + nx * sa;
        ty = oy * ca + ny * sa;
        tz = oz * ca + nz * sa;
        nx = (nx * ca - ox * sa) * cw + bx * sw;
        ny = (ny * ca - oy * sa) * cw + by * sw;
        nz = (nz * ca - oz * sa) * cw + bz * sw;
        px += tx * half;
        py += ty * half;
        pz += tz * half;
      }
      const j = l.first + i;
      const j4 = j * 4;
      const j3 = j * 3;
      place[j4] = px;
      place[j4 + 1] = py;
      place[j4 + 2] = pz;
      way[j4] = tx;
      way[j4 + 1] = ty;
      way[j4 + 2] = tz;
      side[j3] = nx;
      side[j3 + 1] = ny;
      side[j3 + 2] = nz;
    }
    const end = (l.first + l.count - 1) * 4;
    const ex = place[end]!;
    const ey = place[end + 1]!;
    const ez = place[end + 2]! - gone;
    far[k] = (ez + place[l.first * 4 + 2]! - gone) * 0.5 + (ex * ex + ey * ey) * 0.002;
  }
  order.sort((a, b) => far[b]! - far[a]!);
  let at = 0;
  for (let n = 0; n < order.length; n++) {
    const k = order[n]!;
    const l = lines[k]!;
    const u = us[l.level]!;
    const end = (l.first + l.count - 1) * 4;
    const ex = place[end]!;
    const ey = place[end + 1]!;
    const ez = place[end + 2]! - gone;
    const away = Math.hypot(ex, ey, ez) || 1;
    const sees = ease(now.turned * 1.6 - 0.6 * l.late); // how far this one has turned to him
    const opened = ease((now.open * 1.75 - l.late) / 0.75);
    for (let i = 0; i < l.count; i++) {
      const j4 = (l.first + i) * 4;
      const left = (1 - u[i]!) * l.length;
      const back = 1 + left / away; // behind its tip, on his own line of sight
      let x = place[j4]!;
      let y = place[j4 + 1]!;
      let z = place[j4 + 2]! - gone;
      let wx = way[j4]!;
      let wy = way[j4 + 1]!;
      let wz = way[j4 + 2]!;
      if (sees > 0) {
        x += (ex * back - x) * sees;
        y += (ey * back - y) * sees;
        z += (ez * back - z) * sees;
        wx += (-ex / away - wx) * sees;
        wy += (-ey / away - wy) * sees;
        wz += (-ez / away - wz) * sees;
      }
      drawn[at] = x;
      drawn[at + 1] = y;
      drawn[at + 2] = z;
      drawn[at + 3] = l.radius * (0.14 + 0.86 * (1 - u[i]!) ** 0.8);
      drawn[at + 4] = wx;
      drawn[at + 5] = wy;
      drawn[at + 6] = wz;
      drawn[at + 7] = opened;
      drawn[at + 8] = u[i]!;
      drawn[at + 9] = l.level;
      drawn[at + 10] = l.seed;
      drawn[at + 11] = left;
      at += NODE;
    }
    const e = n * TIP;
    tips[e] = ex;
    tips[e + 1] = ey;
    tips[e + 2] = ez;
    tips[e + 3] = sees;
    tips[e + 4] = l.seed;
    tips[e + 5] = l.level;
    tips[e + 6] = l.radius;
    tips[e + 7] = l.late;
  }
  drawn[at + 8] = -1; // (one node more than there are, so that the last line ends)
}
