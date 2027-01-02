/**
 * The body of what is seen in the night sky (docs/OUTSIDENESS.md 4): lines that leave a knot about one point among the stars, fork and fork again, and end each
 * in a curl so fine that from here it is a star. Every line is a curve that carries its children; what moves it is its curvature alone, so nothing of it ever
 * bends like a stick: a curl opens from its root to its tip, each line a little after the one that carries it, and one slow wave runs out through all of them.
 *
 * And each can be turned to look at whoever looks: then it lies along his own line of sight, behind its tip, and of all its length only the tip is seen. That is
 * what a star is. So the thing comes out of the stars by turning away from him, and goes back into them by turning to him.
 *
 * Pure numbers, without Three.js. Its axes: z toward the point, y up, x to the right of whoever looks at it, who stands at 0. `pose` lays every node for a moment
 * and hands the lines over from the farthest to the nearest (`drawn`), as they have to be drawn; between two nodes the picture draws a cubic (shaders/claimLines.ts).
 */

/** How far off the point lies, in the body's own measure: what comes nearer comes nearer by a share of this. */
export const POINT_AT = 100;

interface Line {
  parent: number; // the line that carries it (-1: it leaves the knot itself)
  at: number; // ...and at which of that one's nodes
  level: number;
  first: number;
  count: number;
  length: number;
  from: number; // how far its root is from the point, along those that carry it: what a wave needs to reach it
  side: number; // 1: on the outer side of its parent's bend, and bending the other way; -1: on the inner side
  lean: number; // the angle at which it leaves, in radians (of a limb: away from the way to him)
  roll: number; // how far it is turned out of its parent's plane (of a limb: about the way to him, clockwise from straight up)
  falls: number; // how heavily it hangs when it has come down
  great: number; // how many times thicker it is then
  stem: number; // the stem it begins in (-1: none), and the share of its length within which it has left it
  parts: number;
  stray: number; // how far it strays from a clean curve, as roots and veins do...
  ways: number; // ...and how often along its length
  bend: number; // radians it turns along its first half...
  sweep: number; // ...along its second...
  curl: number; // ...and at its end when it lies open
  shut: number; // and how many more when it is rolled up
  twist: number; // radians it winds about itself
  radius: number;
  seed: number;
  late: number; // 0..1: when it stirs
}

/**
 * What leaves the point: three stems of them, not one of which lies opposite another. Every limb runs out with its stem (`stem`), and leaves it within `parts` of its length: then in
 * which direction it goes (degrees from straight up, clockwise), how steeply away from the way to him, how long it is, how it bends (to the right of the way it goes, as
 * he sees it, is more than 0), and how heavily it hangs when it has come down. Written by hand: this is the composition. No two are alike: one goes right round the
 * sky, some over his head, some down behind the land, and to the left over him a great space stays nearly empty.
 */
const STEMS: readonly { az: number; tilt: number }[] = [{ az: -66, tilt: 76 }, { az: 50, tilt: 70 }, { az: 168, tilt: 62 }];
interface Limb { great?: number; stem: number; parts: number; az: number; tilt: number; length: number; bend: number; sweep: number; curl: number; twist: number; radius: number; late: number; kin: number; falls: number }
const LIMBS: readonly Limb[] = [
  { stem: 0, parts: 0.2, az: -118, tilt: 76, length: 205, bend: 1.5, sweep: 0.9, curl: 2.0, twist: 0.9, radius: 1.1, late: 0.04, kin: 13, falls: 0, great: 2.3 }, // the long one: out to the left, and up and round over the whole of the sky
  { stem: 1, parts: 0.17, az: 34, tilt: 60, length: 165, bend: 1.1, sweep: 1.0, curl: 2.6, twist: -0.8, radius: 1.0, late: 0.14, kin: 11, falls: 1.5, great: 1.7 }, // up to the right, and down behind the land there
  { stem: 0, parts: 0.12, az: -24, tilt: 50, length: 150, bend: -1.3, sweep: -0.3, curl: -2.4, twist: 0.6, radius: 0.95, late: 0.1, kin: 10, falls: 0 }, // over one's head
  { stem: 2, parts: 0.16, az: -126, tilt: 80, length: 150, bend: -0.5, sweep: 1.2, curl: 3.0, twist: -0.7, radius: 0.72, late: 0.24, kin: 10, falls: 1.0 }, // low to the left, and down there
  { stem: 1, parts: 0.24, az: 88, tilt: 80, length: 170, bend: -0.9, sweep: -0.5, curl: -2.6, twist: 1.0, radius: 0.85, late: 0.18, kin: 11, falls: 0.5 }, // the far one on the right
  { stem: 2, parts: 0.2, az: 138, tilt: 68, length: 110, bend: 0.8, sweep: -1.1, curl: 2.4, twist: -1.1, radius: 0.6, late: 0.3, kin: 8, falls: 1.0 },
  { stem: 2, parts: 0.1, az: -168, tilt: 40, length: 112, bend: -0.5, sweep: 0.7, curl: -2.0, twist: 0.5, radius: 0.5, late: 0.4, kin: 7, falls: 0.5 }, // the one that comes down for him
  { stem: 0, parts: 0.3, az: -58, tilt: 88, length: 130, bend: 1.3, sweep: -0.9, curl: -3.2, twist: -0.6, radius: 0.5, late: 0.42, kin: 8, falls: 0 },
  { stem: 1, parts: 0.3, az: 12, tilt: 84, length: 100, bend: -1.4, sweep: 1.0, curl: 3.4, twist: 0.8, radius: 0.42, late: 0.46, kin: 6, falls: 0 },
];

const NODES = [30, 16, 11, 9] as const; // along a line of each level
const KIN = [0, 6, 3, 0] as const; // how many a line of a level carries (the limbs' own number stands above)
const DENSER = 1.4; // how much closer together a line's nodes lie toward its end, where it curls

/** Floats to a node, as it is handed over: where (3), how thick; which way it runs there (3), how far it has turned to him; how far along its line (0..1), its level, a number of its line's own, how far from the point along all that carry it. */
export const NODE = 12;

/** Floats to a tip: where (3), how far its line has turned to him; a number of its own, its level, how thick its line is, when it stirs. */
export const TIP = 8;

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
  /** Every node, line after line, the farthest line first: NODE floats each, and one node more than there are, so that the last line ends. */
  drawn: Float32Array;
  /** Every line's tip, in the same order: TIP floats each. */
  tips: Float32Array;
}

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
  const add = (l: Omit<Line, 'first' | 'count'>): number => {
    const count = NODES[l.level]!;
    lines.push({ ...l, first: nodes, count });
    nodes += count;
    return lines.length - 1;
  };
  const us = NODES.map((n, level) => Float32Array.from({ length: n }, (_, i) => (level ? 1 - (1 - i / (n - 1)) ** DENSER : i / (n - 1) - 0.1 * Math.sin((2 * Math.PI * i) / (n - 1))))); // (a limb's lie close at its root too)
  const nearest = (level: number, u: number): number => us[level]!.findIndex((x, i, all) => i === all.length - 1 || Math.abs(x - u) <= Math.abs(all[i + 1]! - u));
  const grow = (parent: number, kin: number): void => {
    const p = lines[parent]!;
    if (p.level >= NODES.length - 1) return;
    const start = p.level === 0 ? 0.15 : 0.12;
    for (let k = 0; k < kin; k++) {
      const u = start + ((0.94 - start) * (k + spread(0.15, 0.85))) / kin;
      const at = Math.min(p.count - 2, Math.max(1, nearest(p.level, u)));
      const level = p.level + 1;
      const child = add({
        parent, at, level, falls: 0, great: 1 + 0.5 * (p.great - 1), stem: -1, parts: 0, stray: spread(0.7, 2.2), ways: spread(1.1, 2.6),
        side: k % 2 === 0 ? 1 : -1,
        length: p.length * (level === 1 ? spread(0.36, 0.72) : spread(0.34, 0.62)) * (1.12 - 0.55 * u),
        from: p.from + p.length * us[p.level]![at]!,
        lean: spread(0.32, 0.72),
        roll: spread(-0.9, 0.9),
        bend: spread(0.5, 1.5),
        sweep: spread(0.5, 1.6),
        curl: spread(0.6, 2.2) + 4.4 * spread(0, 1) ** 2,
        shut: spread(6, 11),
        twist: spread(-1, 1),
        radius: p.radius * spread(0.46, 0.66) * (1 - 0.4 * u),
        seed: r(),
        late: Math.min(1, p.late + 0.1 + 0.2 * u + spread(0, 0.1)),
      });
      grow(child, KIN[level]!);
    }
  };
  for (const l of LIMBS) {
    const limb = add({
      parent: -1, at: 0, level: 0, side: 1, from: 0, length: l.length, lean: (l.tilt * Math.PI) / 180, roll: (l.az * Math.PI) / 180,
      falls: l.falls, great: l.great ?? 1, stem: l.stem, parts: l.parts, stray: 0.9, ways: 2.6, bend: l.bend, sweep: l.sweep, curl: l.curl, shut: 5, twist: l.twist, radius: l.radius, seed: r(), late: l.late,
    });
    grow(limb, l.kin);
  }
  const made: Made = {
    lines, nodes, drawn: new Float32Array((nodes + 1) * NODE), tips: new Float32Array(lines.length * TIP),
    place: new Float32Array(nodes * 3), way: new Float32Array(nodes * 3), side: new Float32Array(nodes * 3),
    us, order: Uint16Array.from(lines, (_, i) => i), far: new Float32Array(lines.length),
  };
  return made;
}

export interface ClaimPose {
  time: number; // seconds: what moves it
  open: number; // 0: every curl shut; 1: all open
  near: number; // 0..1 of the way between the point and whoever looks
  close: number; // 0: its limbs lie spread over the sky; 1: they have bent toward him, and lie round him
  turned: number; // 1: every line looks at him, and is its tip; 0: none does
  swell: number; // how thick its lines are, × their own
}

const fract = (x: number): number => x - Math.floor(x);
const smooth = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const ease = (x: number): number => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x * (x * (x * 6 - 15) + 10));

/** Lays every node for a moment. Parents come before their children in `lines`, so one walk is enough. */
export function pose(of: ClaimBody, now: ClaimPose): void {
  const { lines, place, way, side, us, order, far, drawn, tips } = of as Made;
  const t = now.time;
  const gone = now.near * POINT_AT;
  for (let k = 0; k < lines.length; k++) {
    const l = lines[k]!;
    const limb = l.parent < 0;
    const lean = limb ? l.lean * (1 - 0.3 * now.close) + 0.05 * Math.sin(t * 0.17 + l.seed * 6.3) : l.lean + 0.06 * Math.sin(t * 0.31 + l.seed * 6.3);
    const roll = limb ? l.roll + 0.06 * Math.sin(t * 0.13 + l.seed * 11) : l.roll;
    const c = Math.cos(lean);
    const s = Math.sin(lean);
    const cr = Math.cos(roll);
    const sr = Math.sin(roll);
    let px = 0;
    let py = 0;
    let pz = POINT_AT;
    let tx: number;
    let ty: number;
    let tz: number;
    let nx: number;
    let ny: number;
    let nz: number;
    let kx = 0;
    let ky = 0;
    let kz = 0;
    let about = 0;
    if (limb) {
      tx = sr * s;
      ty = cr * s;
      tz = -c;
      // it bends within the sky's own face: across the way it goes, seen from him
      nx = cr;
      ny = -sr;
      nz = 0;
      const b = 0.55 * Math.sin(l.seed * 40); // ...a little toward him or away
      nx = nx * Math.cos(b) - sr * c * Math.sin(b);
      ny = ny * Math.cos(b) - cr * c * Math.sin(b);
      nz = -s * Math.sin(b);
      // it begins in its stem's way: turned back out of its own about the axis that leads from the one into the other
      const stem = STEMS[l.stem]!;
      const sl = (stem.tilt * Math.PI) / 180 + 0.16 * (l.seed - 0.5);
      const sa = (stem.az * Math.PI) / 180 + 0.5 * (fract(l.seed * 7.7) - 0.5) + 0.05 * Math.sin(t * 0.11 + l.stem * 2.1);
      const ox = Math.sin(sa) * Math.sin(sl);
      const oy = Math.cos(sa) * Math.sin(sl);
      const oz = -Math.cos(sl);
      kx = oy * tz - oz * ty;
      ky = oz * tx - ox * tz;
      kz = ox * ty - oy * tx;
      const long = Math.hypot(kx, ky, kz) || 1;
      about = Math.atan2(long, ox * tx + oy * ty + oz * tz);
      kx /= long;
      ky /= long;
      kz /= long;
      const back = Math.cos(-about);
      const side_ = Math.sin(-about);
      const along = (kx * nx + ky * ny + kz * nz) * (1 - back);
      const [qx, qy, qz] = [nx, ny, nz];
      nx = qx * back + (ky * qz - kz * qy) * side_ + kx * along;
      ny = qy * back + (kz * qx - kx * qz) * side_ + ky * along;
      nz = qz * back + (kx * qy - ky * qx) * side_ + kz * along;
      tx = ox;
      ty = oy;
      tz = oz;
    } else {
      const j = (lines[l.parent]!.first + l.at) * 3;
      px = place[j]!;
      py = place[j + 1]!;
      pz = place[j + 2]!;
      const ux = way[j]!;
      const uy = way[j + 1]!;
      const uz = way[j + 2]!;
      const vx = side[j]! * l.side;
      const vy = side[j + 1]! * l.side;
      const vz = side[j + 2]! * l.side;
      tx = ux * c - vx * s;
      ty = uy * c - vy * s;
      tz = uz * c - vz * s;
      const mx = -vx * c - ux * s;
      const my = -vy * c - uy * s;
      const mz = -vz * c - uz * s;
      nx = mx * cr + (ty * mz - tz * my) * sr;
      ny = my * cr + (tz * mx - tx * mz) * sr;
      nz = mz * cr + (tx * my - ty * mx) * sr;
    }
    const opened = ease((now.open * 1.8 - l.late) / 0.8);
    const curl = l.curl + Math.sign(l.curl) * l.shut * (1 - opened) + 0.3 * Math.sin(t * 0.42 - l.from * 0.02 + l.seed * 2.1);
    const u = us[l.level]!;
    for (let i = 0; i < l.count; i++) {
      if (i) {
        const du = u[i]! - u[i - 1]!;
        const m = u[i - 1]! + du / 2;
        const wave = 1.1 * Math.sin((l.from + m * l.length) * 0.055 - t * 0.5 + l.seed * 0.8) * (limb ? 0.5 + m : 1) + l.stray * Math.sin(6.28 * (m * l.ways + l.seed * 7));
        const turn = (l.bend * 2 * (1 - m) + l.sweep * 2 * m + curl * 5 * m * m * m * m + wave) * du;
        const wind = l.twist * du;
        const ca = Math.cos(turn);
        const sa = Math.sin(turn);
        const cw = Math.cos(wind);
        const sw = Math.sin(wind);
        const bx = ty * nz - tz * ny;
        const by = tz * nx - tx * nz;
        const bz = tx * ny - ty * nx;
        // the chord of an arc that turns so far, along the middle of its two ends' ways
        const chord = l.length * du * (turn * turn > 1e-6 ? Math.sin(turn / 2) / (turn / 2) : 1);
        const ch = Math.cos(turn / 2);
        const sh = Math.sin(turn / 2);
        px += (tx * ch + nx * sh) * chord;
        py += (ty * ch + ny * sh) * chord;
        pz += (tz * ch + nz * sh) * chord;
        const ox = tx;
        const oy = ty;
        const oz = tz;
        tx = ox * ca + nx * sa;
        ty = oy * ca + ny * sa;
        tz = oz * ca + nz * sa;
        nx = (nx * ca - ox * sa) * cw + bx * sw;
        ny = (ny * ca - oy * sa) * cw + by * sw;
        nz = (nz * ca - oz * sa) * cw + bz * sw;
        if (about && u[i - 1]! < l.parts) { // out of its stem into its own way
          const by = about * (smooth(u[i]! / l.parts) - smooth(u[i - 1]! / l.parts));
          const c1 = Math.cos(by);
          const s1 = Math.sin(by);
          const dt = (kx * tx + ky * ty + kz * tz) * (1 - c1);
          const dn = (kx * nx + ky * ny + kz * nz) * (1 - c1);
          const [vx, vy, vz] = [tx, ty, tz];
          tx = vx * c1 + (ky * vz - kz * vy) * s1 + kx * dt;
          ty = vy * c1 + (kz * vx - kx * vz) * s1 + ky * dt;
          tz = vz * c1 + (kx * vy - ky * vx) * s1 + kz * dt;
          const [mx, my, mz] = [nx, ny, nz];
          nx = mx * c1 + (ky * mz - kz * my) * s1 + kx * dn;
          ny = my * c1 + (kz * mx - kx * mz) * s1 + ky * dn;
          nz = mz * c1 + (kx * my - ky * mx) * s1 + kz * dn;
        }
        if (l.falls > 0) { // it hangs, and comes toward him
          const g = l.falls * now.close * du * 1.6 * m;
          ty -= g;
          tz -= g * 0.35;
          const one = 1 / Math.hypot(tx, ty, tz);
          tx *= one;
          ty *= one;
          tz *= one;
          const off = nx * tx + ny * ty + nz * tz;
          nx -= tx * off;
          ny -= ty * off;
          nz -= tz * off;
          const two = 1 / (Math.hypot(nx, ny, nz) || 1);
          nx *= two;
          ny *= two;
          nz *= two;
        }
      }
      const j = (l.first + i) * 3;
      place[j] = px;
      place[j + 1] = py;
      place[j + 2] = pz;
      way[j] = tx;
      way[j + 1] = ty;
      way[j + 2] = tz;
      side[j] = nx;
      side[j + 1] = ny;
      side[j + 2] = nz;
    }
    const mid = (l.first + (l.count >> 1)) * 3;
    far[k] = place[mid + 2]! - 0.01 * (place[mid]! * place[mid]! + place[mid + 1]! * place[mid + 1]!) ** 0.5;
  }
  order.sort((a, b) => far[b]! - far[a]!);
  let at = 0;
  for (let n = 0; n < order.length; n++) {
    const k = order[n]!;
    const l = lines[k]!;
    const u = us[l.level]!;
    const end = (l.first + l.count - 1) * 3;
    const ex = place[end]!;
    const ey = place[end + 1]!;
    const ez = place[end + 2]! - gone;
    const away = Math.hypot(ex, ey, ez) || 1;
    const thick = now.swell * l.radius * (1 + (l.great - 1) * now.close);
    const start = at;
    for (let i = 0; i < l.count; i++) {
      const j = (l.first + i) * 3;
      const left = (1 - u[i]!) * l.length;
      let x = place[j]!;
      let y = place[j + 1]!;
      let z = place[j + 2]! - gone;
      let wx = way[j]!;
      let wy = way[j + 1]!;
      let wz = way[j + 2]!;
      const sees = ease(now.turned * 2.1 - 0.6 * l.late - 0.5 * u[i]!); // how far this one has turned to him: its root lets go first, and it runs into its tip
      if (sees > 0) {
        const back = 1 + (left * 0.5) / away; // behind its tip, on his own line of sight
        x += (ex * back - x) * sees;
        y += (ey * back - y) * sees;
        z += (ez * back - z) * sees;
        wx *= 1 - sees;
        wy *= 1 - sees;
        wz *= 1 - sees;
      }
      drawn[at] = x;
      drawn[at + 1] = y;
      drawn[at + 2] = z;
      drawn[at + 3] = thick * (1 - sees) ** (1 + 2 * (1 - u[i]!)) * (0.16 + 0.84 * (1 - u[i]!) ** 0.75) * (l.parent < 0 ? 0.3 + 0.7 * smooth(u[i]! / 0.3) : 1); // (out of a point that has no breadth)
      const reach = l.length * (i + 1 < l.count ? u[i + 1]! - u[i]! : u[i]! - u[i - 1]!); // the way, as long as the piece it begins: what the cubic between two nodes is made with
      drawn[at + 4] = wx * reach;
      drawn[at + 5] = wy * reach;
      drawn[at + 6] = wz * reach;
      drawn[at + 7] = sees;
      drawn[at + 8] = u[i]!;
      drawn[at + 9] = l.level;
      drawn[at + 10] = l.seed;
      drawn[at + 11] = l.from + u[i]! * l.length;
      at += NODE;
    }
    if (now.turned > 0 && now.turned < 1) { // while it turns, one part of it is farther round than the next: its way is the way from node to node
      for (let i = 0; i < l.count; i++) {
        const a = start + Math.max(0, i - 1) * NODE;
        const b = start + Math.min(l.count - 1, i + 1) * NODE;
        const k = start + i * NODE;
        const gap = i + 1 < l.count ? u[i + 1]! - u[i]! : u[i]! - u[i - 1]!;
        const per = gap / (u[Math.min(l.count - 1, i + 1)]! - u[Math.max(0, i - 1)]!);
        drawn[k + 4] = (drawn[b]! - drawn[a]!) * per;
        drawn[k + 5] = (drawn[b + 1]! - drawn[a + 1]!) * per;
        drawn[k + 6] = (drawn[b + 2]! - drawn[a + 2]!) * per;
      }
    }
    const e = n * TIP;
    tips[e] = ex;
    tips[e + 1] = ey;
    tips[e + 2] = ez;
    tips[e + 3] = ease(now.turned * 2.1 - 0.6 * l.late - 0.5);
    tips[e + 4] = l.seed;
    tips[e + 5] = l.level;
    tips[e + 6] = l.radius;
    tips[e + 7] = l.late;
  }
  drawn[at + 8] = -1;
}
